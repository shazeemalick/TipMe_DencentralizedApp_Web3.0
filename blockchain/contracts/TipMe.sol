// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract TipMe {
    struct Tip {
        address sender;
        uint256 amount;
        string message;
        uint256 timestamp;
    }

    Tip[] public tips;
    address public immutable manager;

    event NewTip(address indexed from, uint256 amount, string message, uint256 timestamp);
    event Withdrawal(uint256 amount, uint256 timestamp);

    constructor() {
        manager = msg.sender;
    }

    /**
     * @dev Fund the dapp with a message.
     */
    function fund(string memory _message) public payable {
        require(msg.value > 0, "Amount must be greater than 0");

        tips.push(Tip({
            sender: msg.sender,
            amount: msg.value,
            message: _message,
            timestamp: block.timestamp
        }));

        emit NewTip(msg.sender, msg.value, _message, block.timestamp);
    }

    /**
     * @dev Withdraw all funds to the manager's account.
     */
    function withdraw() public {
        require(msg.sender == manager, "Only the manager can withdraw");
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds available for withdrawal");

        (bool success, ) = manager.call{value: balance}("");
        require(success, "Withdrawal failed");

        emit Withdrawal(balance, block.timestamp);
    }

    /**
     * @dev Returns all tips.
     */
    function getAllTips() public view returns (Tip[] memory) {
        return tips;
    }

    /**
     * @dev Returns the contract balance.
     */
    function getBalance() public view returns (uint256) {
        return address(this).balance;
    }
}
