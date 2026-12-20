// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, ebool, euint32, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title QuietCircle
/// @notice Private rotating savings circles (ajo / esusu / tanda / chit fund / hui) with an
/// encrypted, portable credit record ("Credit Passport").
///
/// Every round each member pays the same encrypted contribution in a confidential ERC-7984
/// token, and one member receives the whole pot. Rounds rotate in join order, and the organizer
/// is paid last: whoever sets up a circle cannot take the first pot and walk away.
///
/// What stays encrypted (FHE):
///  - the contribution amount (readable by circle members only)
///  - the pot and each payout (readable by the recipient only, through their token balance)
///  - whether a member's payment was full or short (readable by that member only)
///  - whether a recipient forfeited their pot by paying short (each payer just sees their own
///    payment come back)
///  - each member's running on-time count (readable by that member, and by anyone they share
///    a one-bit Passport proof with)
///
/// What is public (by design of a public chain):
///  - member addresses, the payout order, round timing
///  - whether a member *called* contribute in a round (a member who never calls is visibly late)
///  - how many rounds each address has been due (plaintext counter)
contract QuietCircle is ZamaMultiChainConfig, ReentrancyGuard {
    uint8 public constant MAX_MEMBERS = 12;
    uint8 public constant MIN_MEMBERS = 2;
    /// @notice Pass as maxMisses to let anyone join without a Passport check.
    uint32 public constant NO_PASSPORT_CHECK = type(uint32).max;

    struct Circle {
        string name;
        address organizer;
        uint32 roundDuration; // seconds
        uint32 maxMisses; // Passport requirement for joining, NO_PASSPORT_CHECK to disable
        uint64 startTime; // 0 until started
        uint64 roundStart; // when the current round opened (start, then each closeRound)
        uint8 currentRound;
        uint8 contributedThisRound;
        bool finished;
        euint64 contribution; // encrypted, members only
        euint64 pot; // encrypted, nobody but the contract until paid out
        address[] members; // join order until start, payout order after (organizer moved last)
    }

    IERC7984 public immutable token;

    uint256 public circleCount;
    mapping(uint256 => Circle) private _circles;
    mapping(uint256 => mapping(address => bool)) public isMember;
    mapping(uint256 => mapping(address => bool)) public hasRequested;
    mapping(uint256 => address[]) private _applicants;
    mapping(uint256 => mapping(uint8 => mapping(address => bool))) public hasContributed;

    /// @dev Encrypted flag: did this member's latest payment in this circle cover the full amount?
    mapping(uint256 => mapping(address => ebool)) private _lastPaidInFull;
    /// @dev Encrypted: has this member paid every round of this circle in full so far?
    mapping(uint256 => mapping(address => ebool)) private _paidInFullSoFar;
    /// @dev Encrypted amount this member moved in their latest payment (refunded if the pot is forfeited).
    mapping(uint256 => mapping(address => euint64)) private _lastMoved;
    /// @dev Encrypted one-bit join check, readable by the organizer.
    mapping(uint256 => mapping(address => ebool)) private _joinCheck;

    /// @dev Credit Passport, across all circles in this contract.
    mapping(address => euint32) private _onTimeCount; // encrypted
    mapping(address => uint32) public roundsDue; // public
    mapping(address => mapping(address => ebool)) private _passportProof; // member => viewer => bit
    /// @notice The missed-rounds limit of the latest proof a member shared with a viewer (public).
    mapping(address => mapping(address => uint32)) public passportLimit;

    event CircleCreated(uint256 indexed circleId, address indexed organizer, string name, uint32 maxMisses);
    event JoinRequested(uint256 indexed circleId, address indexed applicant);
    event MemberJoined(uint256 indexed circleId, address indexed member);
    event CircleStarted(uint256 indexed circleId, uint64 startTime);
    event Contributed(uint256 indexed circleId, uint8 indexed round, address indexed member);
    event RoundClosed(uint256 indexed circleId, uint8 indexed round, address indexed recipient);
    event CircleFinished(uint256 indexed circleId);
    event PassportShared(address indexed member, address indexed viewer, uint32 maxMisses);

    error NotOrganizer();
    error NotMember();
    error AlreadyMember();
    error AlreadyRequested();
    error NoRequest();
    error CircleFull();
    error NotEnoughMembers();
    error AlreadyStarted();
    error NotStarted();
    error CircleIsFinished();
    error AlreadyContributed();
    error RoundOver();
    error RoundNotOver();
    error PassportRequired();
    error NoPassportNeeded();
    error InvalidDuration();
    error UnknownCircle();

    constructor(IERC7984 token_) {
        token = token_;
    }

    // ------------------------------------------------------------------
    // Circle lifecycle
    // ------------------------------------------------------------------

    /// @notice Create a circle. The organizer joins first and is moved to the end of the payout
    /// order when the circle starts, so they receive the last pot.
    /// @param encContribution encrypted per-round contribution, in token units
    function createCircle(
        string calldata name,
        externalEuint64 encContribution,
        bytes calldata inputProof,
        uint32 roundDuration,
        uint32 maxMisses
    ) external returns (uint256 circleId) {
        if (roundDuration == 0) revert InvalidDuration();
        circleId = ++circleCount;
        Circle storage c = _circles[circleId];
        c.name = name;
        c.organizer = msg.sender;
        c.roundDuration = roundDuration;
        c.maxMisses = maxMisses;
        c.contribution = FHE.fromExternal(encContribution, inputProof);
        FHE.allowThis(c.contribution);
        emit CircleCreated(circleId, msg.sender, name, maxMisses);
        _addMember(circleId, c, msg.sender);
    }

    /// @notice Join a circle that has no Passport requirement.
    function join(uint256 circleId) external {
        Circle storage c = _openCircle(circleId);
        if (c.maxMisses != NO_PASSPORT_CHECK) revert PassportRequired();
        _addMember(circleId, c, msg.sender);
    }

    /// @notice Ask to join a circle that checks the Credit Passport. The organizer receives one
    /// encrypted bit: "has paid at least one round in full and missed at most maxMisses of their
    /// past rounds". Nothing else. A wallet with no history answers no.
    function requestToJoin(uint256 circleId) external {
        Circle storage c = _openCircle(circleId);
        if (c.maxMisses == NO_PASSPORT_CHECK) revert NoPassportNeeded();
        if (isMember[circleId][msg.sender]) revert AlreadyMember();
        if (hasRequested[circleId][msg.sender]) revert AlreadyRequested();
        hasRequested[circleId][msg.sender] = true;
        _applicants[circleId].push(msg.sender);

        ebool ok = _meetsPassport(msg.sender, c.maxMisses);
        _joinCheck[circleId][msg.sender] = ok;
        FHE.allowThis(ok);
        FHE.allow(ok, c.organizer);
        FHE.allow(ok, msg.sender);
        emit JoinRequested(circleId, msg.sender);
    }

    /// @notice Organizer admits an applicant after privately decrypting their Passport bit.
    function approve(uint256 circleId, address applicant) external {
        Circle storage c = _openCircle(circleId);
        if (msg.sender != c.organizer) revert NotOrganizer();
        if (!hasRequested[circleId][applicant]) revert NoRequest();
        _addMember(circleId, c, applicant);
    }

    /// @notice Start round 0. Members must have made this contract an operator on the token.
    function start(uint256 circleId) external {
        Circle storage c = _openCircle(circleId);
        if (msg.sender != c.organizer) revert NotOrganizer();
        if (c.members.length < MIN_MEMBERS) revert NotEnoughMembers();
        c.startTime = uint64(block.timestamp);
        c.roundStart = c.startTime;
        // payout order: everyone else in join order, then the organizer
        address[] storage m = c.members;
        address organizer = m[0];
        for (uint256 i = 1; i < m.length; i++) {
            m[i - 1] = m[i];
        }
        m[m.length - 1] = organizer;
        emit CircleStarted(circleId, c.startTime);
    }

    /// @notice Pay this round's contribution. The contract pulls the encrypted amount from the
    /// caller's confidential balance. If the balance is short, the token moves an encrypted zero
    /// instead of reverting, so nobody else can tell the payment was short.
    function contribute(uint256 circleId) external nonReentrant {
        Circle storage c = _runningCircle(circleId);
        if (!isMember[circleId][msg.sender]) revert NotMember();
        uint8 round = c.currentRound;
        if (hasContributed[circleId][round][msg.sender]) revert AlreadyContributed();
        if (block.timestamp >= roundDeadline(circleId)) revert RoundOver();

        hasContributed[circleId][round][msg.sender] = true;
        c.contributedThisRound += 1;

        euint64 required = c.contribution;
        FHE.allowTransient(required, address(token));
        euint64 moved = token.confidentialTransferFrom(msg.sender, address(this), required);

        ebool inFull = FHE.eq(moved, required);
        _lastPaidInFull[circleId][msg.sender] = inFull;
        FHE.allowThis(inFull);
        FHE.allow(inFull, msg.sender);

        ebool soFar = _paidInFullSoFar[circleId][msg.sender];
        soFar = FHE.isInitialized(soFar) ? FHE.and(soFar, inFull) : inFull;
        _paidInFullSoFar[circleId][msg.sender] = soFar;
        FHE.allowThis(soFar);

        _lastMoved[circleId][msg.sender] = moved;
        FHE.allowThis(moved);

        // Only a full, non-zero payment counts for the Passport: a 0-amount circle builds no record.
        ebool counts = FHE.and(inFull, FHE.gt(moved, uint64(0)));
        euint32 onTime = _onTimeCount[msg.sender];
        onTime = FHE.select(counts, FHE.add(onTime, 1), onTime);
        _onTimeCount[msg.sender] = onTime;
        FHE.allowThis(onTime);
        FHE.allow(onTime, msg.sender);

        c.pot = FHE.add(c.pot, moved);
        FHE.allowThis(c.pot);

        emit Contributed(circleId, round, msg.sender);
    }

    /// @notice Pay the pot to this round's recipient and move to the next round. Anyone can call
    /// it once the round deadline passes, or as soon as every member has contributed.
    /// The recipient gets the pot only if they paid every round so far in full. Otherwise everyone
    /// who paid this round gets their own payment back. A skipped round is public; a short payment
    /// is checked under encryption, and the same transfers happen either way.
    function closeRound(uint256 circleId) external nonReentrant {
        Circle storage c = _runningCircle(circleId);
        uint8 round = c.currentRound;
        if (c.contributedThisRound < c.members.length && block.timestamp < roundDeadline(circleId)) {
            revert RoundNotOver();
        }

        address recipient = c.members[round];
        euint64 payout = c.pot;
        bool hasPayout = FHE.isInitialized(payout);

        // effects
        c.pot = euint64.wrap(bytes32(0)); // uninitialized handle == empty pot
        c.contributedThisRound = 0;
        for (uint256 i = 0; i < c.members.length; i++) {
            roundsDue[c.members[i]] += 1;
        }
        c.currentRound = round + 1;
        c.roundStart = uint64(block.timestamp); // the next round gets its full length, however late this close
        if (c.currentRound == c.members.length) {
            c.finished = true;
        }
        emit RoundClosed(circleId, round, recipient);
        if (c.finished) emit CircleFinished(circleId);

        // interactions
        if (hasPayout) _payOut(circleId, c.members, round, recipient, payout);
    }

    function _payOut(uint256 circleId, address[] storage m, uint8 round, address recipient, euint64 payout)
        private
    {
        if (!_paidEveryRound(circleId, recipient, round)) {
            for (uint256 i = 0; i < m.length; i++) {
                if (hasContributed[circleId][round][m[i]]) _send(m[i], _lastMoved[circleId][m[i]]);
            }
            return;
        }
        ebool ok = _paidInFullSoFar[circleId][recipient];
        euint64 zero = FHE.asEuint64(0);
        _send(recipient, FHE.select(ok, payout, zero));
        for (uint256 i = 0; i < m.length; i++) {
            if (hasContributed[circleId][round][m[i]]) {
                _send(m[i], FHE.select(ok, zero, _lastMoved[circleId][m[i]]));
            }
        }
    }

    function _send(address to, euint64 amount) private {
        FHE.allowTransient(amount, address(token));
        token.confidentialTransfer(to, amount);
    }

    function _paidEveryRound(uint256 circleId, address member, uint8 upTo) private view returns (bool) {
        for (uint8 r = 0; r <= upTo; r++) {
            if (!hasContributed[circleId][r][member]) return false;
        }
        return true;
    }

    // ------------------------------------------------------------------
    // Credit Passport
    // ------------------------------------------------------------------

    /// @notice Share one encrypted bit with `viewer`: "I have paid at least one round in full and
    /// missed at most `maxMisses` of my past rounds". The viewer can decrypt only that bit, never
    /// the count or any amount.
    function sharePassport(address viewer, uint32 maxMisses) external returns (ebool proof) {
        proof = _meetsPassport(msg.sender, maxMisses);
        _passportProof[msg.sender][viewer] = proof;
        passportLimit[msg.sender][viewer] = maxMisses;
        FHE.allowThis(proof);
        FHE.allow(proof, viewer);
        FHE.allow(proof, msg.sender);
        emit PassportShared(msg.sender, viewer, maxMisses);
    }

    function _meetsPassport(address member, uint32 maxMisses) internal returns (ebool) {
        uint32 due = roundsDue[member];
        uint32 minOnTime = due > maxMisses ? due - maxMisses : 0;
        if (minOnTime == 0) minOnTime = 1; // no history is not a good history
        return FHE.ge(_onTimeCount[member], minOnTime);
    }

    // ------------------------------------------------------------------
    // Views (encrypted values are returned as handles; decrypt with the Zama SDK)
    // ------------------------------------------------------------------

    function getCircle(uint256 circleId)
        external
        view
        returns (
            string memory name,
            address organizer,
            uint32 roundDuration,
            uint32 maxMisses,
            uint64 startTime,
            uint8 currentRound,
            uint8 contributedThisRound,
            bool finished,
            address[] memory members
        )
    {
        Circle storage c = _circle(circleId);
        return (
            c.name,
            c.organizer,
            c.roundDuration,
            c.maxMisses,
            c.startTime,
            c.currentRound,
            c.contributedThisRound,
            c.finished,
            c.members
        );
    }

    /// @notice Everyone who asked to join (approved ones are also in the member list).
    function getApplicants(uint256 circleId) external view returns (address[] memory) {
        _circle(circleId);
        return _applicants[circleId];
    }

    function roundDeadline(uint256 circleId) public view returns (uint64) {
        Circle storage c = _circle(circleId);
        if (c.startTime == 0) return 0;
        return c.roundStart + c.roundDuration;
    }

    function contributionOf(uint256 circleId) external view returns (euint64) {
        return _circle(circleId).contribution;
    }

    function lastPaidInFull(uint256 circleId, address member) external view returns (ebool) {
        return _lastPaidInFull[circleId][member];
    }

    function joinCheck(uint256 circleId, address applicant) external view returns (ebool) {
        return _joinCheck[circleId][applicant];
    }

    function onTimeCount(address member) external view returns (euint32) {
        return _onTimeCount[member];
    }

    function passportProof(address member, address viewer) external view returns (ebool) {
        return _passportProof[member][viewer];
    }

    // ------------------------------------------------------------------
    // Internal
    // ------------------------------------------------------------------

    function _addMember(uint256 circleId, Circle storage c, address member) internal {
        if (isMember[circleId][member]) revert AlreadyMember();
        if (c.members.length >= MAX_MEMBERS) revert CircleFull();
        isMember[circleId][member] = true;
        c.members.push(member);
        FHE.allow(c.contribution, member);
        emit MemberJoined(circleId, member);
    }

    function _circle(uint256 circleId) internal view returns (Circle storage c) {
        c = _circles[circleId];
        if (c.organizer == address(0)) revert UnknownCircle();
    }

    function _openCircle(uint256 circleId) internal view returns (Circle storage c) {
        c = _circle(circleId);
        if (c.startTime != 0) revert AlreadyStarted();
    }

    function _runningCircle(uint256 circleId) internal view returns (Circle storage c) {
        c = _circle(circleId);
        if (c.startTime == 0) revert NotStarted();
        if (c.finished) revert CircleIsFinished();
    }
}
