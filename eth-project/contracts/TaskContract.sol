// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract TaskContract {
    struct Task {
        string description;
        bool completed;
        address owner;
    }

    Task[] public tasks;
    mapping(address => uint[]) public ownerTaskIds;

    event TaskCreated(uint taskId, string description, address owner);
    event TaskCompleted(uint taskId, address completer);

    function createTask(string memory _description) public {
        tasks.push(Task({
            description: _description,
            completed: false,
            owner: msg.sender
        }));
        uint taskId = tasks.length - 1;
        ownerTaskIds[msg.sender].push(taskId);
        emit TaskCreated(taskId, _description, msg.sender);
    }

    function completeTask(uint _taskId) public {
        require(_taskId < tasks.length, "Task does not exist");
        require(!tasks[_taskId].completed, "Task already completed");
        
        tasks[_taskId].completed = true;
        emit TaskCompleted(_taskId, msg.sender);
    }

    function getTask(uint _taskId) public view returns (string memory, bool, address) {
        require(_taskId < tasks.length, "Task does not exist");
        Task memory task = tasks[_taskId];
        return (task.description, task.completed, task.owner);
    }

    function getTaskCount() public view returns (uint) {
        return tasks.length;
    }

    function getMyTasks() public view returns (uint[] memory) {
        return ownerTaskIds[msg.sender];
    }
}
