const hre = require("hardhat");

async function main() {
    const TipMe = await hre.ethers.getContractFactory("TipMe");
    const tipMe = await TipMe.deploy();

    await tipMe.waitForDeployment();

    console.log("TipMe deployed to:", await tipMe.getAddress());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
