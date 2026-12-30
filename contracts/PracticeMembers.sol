// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {DemoUSD} from "./DemoUSD.sol";
import {QuietCircle} from "./QuietCircle.sol";

/// @title PracticeMember
/// @notice TESTNET / DEMO ONLY. One simulated circle member. It uses QuietCircle exactly as a
/// person's wallet would: it joins, pays its encrypted contribution and receives its pot.
contract PracticeMember {
    address private immutable _hub;
    QuietCircle private immutable _circle;
    DemoUSD private immutable _token;

    error NotHub();

    modifier onlyHub() {
        if (msg.sender != _hub) revert NotHub();
        _;
    }

    constructor(QuietCircle circle_, DemoUSD token_) {
        _hub = msg.sender;
        _circle = circle_;
        _token = token_;
        token_.setOperator(address(circle_), type(uint48).max);
    }

    /// @dev Tops up from the faucet once per round the deposit covers, so the deposit is always full
    /// when the contribution is at most the faucet cap.
    function join(uint256 circleId) external onlyHub {
        uint64 cap = _token.FAUCET_CAP();
        for (uint256 i = _circle.depositRounds(circleId); i > 0; i--) {
            _token.faucet(cap);
        }
        _circle.join(circleId);
    }

    /// @dev Tops up from the public faucet first, so any contribution up to the faucet cap is
    /// covered. A practice member never learns the encrypted amount it is asked to pay.
    function pay(uint256 circleId) external onlyHub {
        _token.faucet(_token.FAUCET_CAP());
        _circle.contribute(circleId);
    }
}

/// @title PracticeMembers
/// @notice TESTNET / DEMO ONLY. Lets one person try a whole circle with one wallet: the organizer
/// adds up to three practice members, and one call per round makes them pay in.
///
/// Practice members have no special rights in QuietCircle. They always pay on time, and in full
/// when the contribution is at most DemoUSD's faucet cap. For a larger contribution they may
/// pay short, which stays encrypted like any other short payment.
contract PracticeMembers {
    uint8 public constant COUNT = 3;

    QuietCircle public immutable circle;
    PracticeMember[COUNT] private _members;

    event PracticeMembersAdded(uint256 indexed circleId, uint8 count);
    event PracticeMembersPaid(uint256 indexed circleId, uint8 indexed round, uint8 count);

    error NotOrganizer();
    error InvalidCount();
    error NothingToPay();

    constructor(QuietCircle circle_) {
        circle = circle_;
        DemoUSD token = DemoUSD(address(circle_.token()));
        for (uint256 i = 0; i < COUNT; i++) {
            _members[i] = new PracticeMember(circle_, token);
        }
    }

    /// @notice Add the first `count` practice members to your own circle, before it starts. Only
    /// the organizer can, so nobody can fill someone else's circle. The circle must be open to
    /// anyone (no Credit Passport check).
    function addTo(uint256 circleId, uint8 count) external {
        if (count == 0 || count > COUNT) revert InvalidCount();
        (, address organizer, , , , , , , ) = circle.getCircle(circleId);
        if (msg.sender != organizer) revert NotOrganizer();
        for (uint256 i = 0; i < count; i++) {
            _members[i].join(circleId);
        }
        emit PracticeMembersAdded(circleId, count);
    }

    /// @notice Make every practice member in this circle that has not paid this round pay now.
    /// Anyone can call it: it only ever spends the practice members' own demo tokens.
    function payRound(uint256 circleId) external {
        (, , , , , uint8 round, , , ) = circle.getCircle(circleId);
        uint8 paid;
        for (uint256 i = 0; i < COUNT; i++) {
            address member = address(_members[i]);
            if (!circle.isMember(circleId, member) || circle.hasContributed(circleId, round, member)) continue;
            _members[i].pay(circleId);
            paid++;
        }
        if (paid == 0) revert NothingToPay();
        emit PracticeMembersPaid(circleId, round, paid);
    }

    /// @notice Addresses of the practice members, so an app can label them as simulated.
    function members() external view returns (address[COUNT] memory list) {
        for (uint256 i = 0; i < COUNT; i++) {
            list[i] = address(_members[i]);
        }
    }
}
