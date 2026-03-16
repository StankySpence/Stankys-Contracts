const hre = require("hardhat");

async function main() {
  console.log("Deploying TaskContract...");
  
  const TaskContract = await hre.ethers.getContractFactory("TaskContract");
  const contract = await TaskContract.deploy();
  
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  
  console.log("TaskContract deployed to:", address);
  console.log("Save this address for interacting with the contract!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
