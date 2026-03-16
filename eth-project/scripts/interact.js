const hre = require("hardhat");

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

async function main() {
  const [signer] = await hre.ethers.getSigners();
  const factory = await hre.ethers.getContractFactory("TaskContract", signer);
  const contract = factory.attach(CONTRACT_ADDRESS);

  console.log("Using account:", signer.address);
  console.log("\n--- Creating a task ---");
  
  const tx = await contract.createTask("Complete Ethereum tutorial");
  const receipt = await tx.wait();
  console.log("Task created! Transaction:", receipt.hash);

  console.log("\n--- Checking task count ---");
  const count = await contract.getTaskCount();
  console.log("Total tasks:", count.toString());

  console.log("\n--- Reading task #0 ---");
  const task = await contract.getTask(0);
  console.log("Description:", task[0]);
  console.log("Completed:", task[1]);
  console.log("Owner:", task[2]);

  console.log("\n--- Completing task #0 ---");
  const completeTx = await contract.completeTask(0);
  await completeTx.wait();
  console.log("Task completed! Transaction:", completeTx.hash);

  console.log("\n--- Verifying task #0 ---");
  const updatedTask = await contract.getTask(0);
  console.log("Description:", updatedTask[0]);
  console.log("Completed:", updatedTask[1]);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
