import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';

const BEDR_ADDRESS = "0xb8176a66c0d0a84cfd4e403c89cf3416b1e798ad";
const STANKY_WALLET = "0x6f3DFe0F8064e3b94d86B76eb546Cc7443f4D045"; 

function App() {
  const [data, setData] = useState({ balance: "0", status: "CONNECTING..." });
  const [isMinting, setIsMinting] = useState(false);

  // 1. READ LOGIC: Optimized interval polling
  useEffect(() => {
    const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
    const contract = new ethers.Contract(BEDR_ADDRESS, [
      "function balanceOf(address) view returns (uint256)"
    ], provider);

    const syncNetwork = async () => {
      try {
        const bal = await contract.balanceOf(STANKY_WALLET);
        setData({ balance: ethers.formatUnits(bal, 18), status: "ONLINE (LOCAL FORK)" });
      } catch (e) {
        console.error("Connection error:", e);
        setData(prev => ({ ...prev, status: "OFFLINE (CHECK NODE)" }));
      }
    };
    
    syncNetwork();
    const interval = setInterval(syncNetwork, 3000);
    return () => clearInterval(interval);
  }, []);

  // 2. WRITE LOGIC: Minting BEDR
  const handleMint = async () => {
    try {
      setIsMinting(true);
      const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
      
      // Grab Anvil's first default account to sign the transaction
      const signer = await provider.getSigner(); 
      
      // We add the mint function to our ABI here
      const contract = new ethers.Contract(BEDR_ADDRESS, [
        "function mint(address to, uint256 amount) public",
        "function balanceOf(address) view returns (uint256)"
      ], signer);

      // Mint 100 BEDR (adjust amount as needed)
      const mintAmount = ethers.parseUnits("100", 18);
      const tx = await contract.mint(STANKY_WALLET, mintAmount);
      
      setData(prev => ({ ...prev, status: "AWAITING TX..." }));
      await tx.wait(); // Wait for block confirmation
      
      setData(prev => ({ ...prev, status: "ONLINE (LOCAL FORK)" }));
    } catch (error) {
      console.error("Mint failed. Does the contract have a public mint() function?", error);
      alert("Minting failed! Check the console.");
    } finally {
      setIsMinting(false);
    }
  };

  // 3. UTILITY LOGIC: Copy Operator Address
  const handleOperatorClick = () => {
    navigator.clipboard.writeText(STANKY_WALLET);
    alert(`Operator address ${STANKY_WALLET} copied to clipboard!`);
  };

  // INSTITUTIONAL-GRADE STYLING
  const styles = {
    app: { backgroundColor: '#07090c', minHeight: '100vh', color: '#ffffff', fontFamily: 'monospace', padding: '20px', margin: 0 },
    container: { maxWidth: '1100px', margin: '0 auto' },
    
    topNav: { display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' },
    btnUpgrade: { backgroundColor: '#00ffa3', color: '#000000', border: 'none', padding: '8px 16px', fontSize: '11px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '1px', cursor: 'pointer', borderRadius: '3px', boxShadow: '0 0 12px rgba(0, 255, 163, 0.3)' },

    headerCenter: { textAlign: 'center', marginBottom: '60px' },
    overline: { color: '#8b949e', fontSize: '10px', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '15px' },
    mainTitle: { fontSize: '42px', fontWeight: '900', margin: '0 0 15px 0', letterSpacing: '-1px' },
    subtitle: { color: '#8b949e', fontSize: '13px', marginBottom: '30px' },
    
    buttonRow: { display: 'flex', justifyContent: 'center', gap: '15px' },
    btnPrimary: { backgroundColor: '#0d1117', color: '#00ffa3', border: '1px solid #00ffa3', padding: '10px 20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', cursor: isMinting ? 'not-allowed' : 'pointer', borderRadius: '2px', opacity: isMinting ? 0.6 : 1 },
    btnSecondary: { backgroundColor: 'transparent', color: '#8b949e', border: '1px solid #30363d', padding: '10px 20px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', cursor: 'pointer', borderRadius: '2px' },

    statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', marginBottom: '50px' },
    statBox: { backgroundColor: '#0d1117', border: '1px solid #1f2937', padding: '30px 20px', textAlign: 'center', borderRadius: '4px' },
    statValue: { fontSize: '28px', fontWeight: 'bold', color: '#00ffa3', marginBottom: '8px' },
    statValueWhite: { fontSize: '28px', fontWeight: 'bold', color: '#ffffff', marginBottom: '8px' },
    statLabel: { fontSize: '10px', color: '#8b949e', textTransform: 'uppercase', letterSpacing: '1px' },

    sectionHeader: { fontSize: '11px', color: '#00ffa3', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '15px', borderBottom: '1px solid #1f2937', paddingBottom: '10px' }
  };

  const formatAddress = (addr) => `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;

  return (
    <div style={styles.app}>
      <div style={styles.container}>
        
        <div style={styles.topNav}>
          <button style={styles.btnUpgrade}>⚡ UPGRADE</button>
        </div>

        <div style={styles.headerCenter}>
          <div style={styles.overline}>ON-CHAIN INFRASTRUCTURE PLATFORM</div>
          <h1 style={styles.mainTitle}>Stanky Enterprises LLC.</h1>
          <p style={styles.subtitle}>Institutional-grade asset management & tokenomics framework — Rebuilding the Legacy.</p>
          
          <div style={styles.buttonRow}>
            {/* WIRED MINT BUTTON */}
            <button 
              style={styles.btnPrimary} 
              onClick={handleMint}
              disabled={isMinting}
            >
              {isMinting ? 'MINTING...' : 'Mint BEDR'}
            </button>
            
            {/* WIRED OPERATOR BUTTON */}
            <button 
              style={styles.btnSecondary}
              onClick={handleOperatorClick}
            >
              Operator: dollas.base.eth
            </button>
          </div>
        </div>

        <div style={styles.statsGrid}>
          <div style={styles.statBox}>
            <div style={styles.statValue}>{data.balance}</div>
            <div style={styles.statLabel}>BEDR BALANCE</div>
          </div>
          <div style={styles.statBox}>
            <div style={data.status.includes('OFFLINE') ? { ...styles.statValue, color: '#ff4444' } : styles.statValue}>
              {data.status.includes('OFFLINE') ? '0' : '1'}
            </div>
            <div style={styles.statLabel}>ACTIVE NODES</div>
          </div>
          <div style={styles.statBox}>
            <div style={{...styles.statValueWhite, fontSize: '22px', marginTop: '6px'}}>{formatAddress(STANKY_WALLET)}</div>
            <div style={styles.statLabel}>VERIFIED WALLET</div>
          </div>
          <div style={styles.statBox}>
            <div style={{...styles.statValueWhite, color: '#f1c40f'}}>DIAMOND</div>
            <div style={styles.statLabel}>SECURITY TIER</div>
          </div>
        </div>

        <div style={styles.sectionHeader}>Network Identity</div>
        <div style={{ display: 'flex', gap: '15px' }}>
          <div style={{ ...styles.statBox, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '2px solid #00ffa3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00ffa3', fontWeight: 'bold' }}>B</div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ color: '#fff', fontWeight: 'bold', fontSize: '14px' }}>Base Anvil Fork</div>
                <div style={{ color: '#8b949e', fontSize: '10px' }}>ID: 8453</div>
              </div>
            </div>
            <div style={{ color: '#00ffa3', fontWeight: 'bold', fontSize: '14px' }}>{data.status}</div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default App;
