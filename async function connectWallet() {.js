async function connectWallet() {
    let provider;
    
    // 1. Force find the REAL MetaMask in the crowd
    if (window.ethereum && window.ethereum.providers) {
        // If multiple wallets exist, find the one specifically marked as MetaMask
        provider = window.ethereum.providers.find((p) => p.isMetaMask);
    } else if (window.ethereum && window.ethereum.isMetaMask) {
        provider = window.ethereum;
    }

    if (!provider) {
        return alert("The Machine can't find MetaMask! Make sure other wallets are disabled.");
    }

    try {
        // 2. The Handshake
        const accounts = await provider.request({ 
            method: 'eth_requestAccounts' 
        });
        
        // 3. Set the global Signer so the 'Execute' buttons work later
        window.activeProvider = new ethers.providers.Web3Provider(provider);
        window.activeSigner = window.activeProvider.getSigner();
        
        document.getElementById('connectBtn').innerText = "Wallet: " + accounts[0].slice(0,6);
        document.getElementById('connectBtn').style.background = "#10b981";
        console.log("Welcome to the Machine. Connected as:", accounts[0]);

    } catch (err) {
        // This catches the 'Phantom Rejection'
        console.error("Wallet Glitch:", err);
        alert("Connection Error: " + err.message);
    }
}