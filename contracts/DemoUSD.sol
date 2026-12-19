// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaMultiChainConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";

/// @title DemoUSD
/// @notice TESTNET / DEMO ONLY. A confidential ERC-7984 stablecoin with a public faucet,
/// so anyone can try QuietCircle without real funds. Balances and transfers are encrypted.
/// The faucet amount itself is public (it is a plaintext mint), which is fine for a demo.
contract DemoUSD is ERC7984, ZamaMultiChainConfig {
    /// @notice Max amount one faucet call can mint: 1,000 dUSD (6 decimals).
    uint64 public constant FAUCET_CAP = 1_000 * 1e6;

    error FaucetCapExceeded();

    constructor() ERC7984("Demo USD (confidential)", "dUSD", "") {}

    /// @notice Mint demo tokens to the caller.
    function faucet(uint64 amount) external {
        if (amount > FAUCET_CAP) revert FaucetCapExceeded();
        _mint(msg.sender, FHE.asEuint64(amount));
    }
}
