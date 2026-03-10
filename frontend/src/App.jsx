import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Wallet, MessageSquare, Send, LayoutDashboard, Coins, ArrowUpRight, TrendingUp, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import TipMeABI from './contracts/TipMe.json';

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

function App() {
  const [account, setAccount] = useState("");
  const [balance, setBalance] = useState("0");
  const [contract, setContract] = useState(null);
  const [tips, setTips] = useState([]);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isManager, setIsManager] = useState(false);

  useEffect(() => {
    checkWallet();
  }, []);

  const checkWallet = async () => {
    if (window.ethereum) {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      if (accounts.length > 0) {
        setAccount(accounts[0]);
        initEthers();
      }
    }
  };

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        initEthers();
      } catch (error) {
        console.error("User denied account access");
      }
    } else {
      alert("Please install MetaMask!");
    }
  };

  const initEthers = async () => {
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const tipMeContract = new ethers.Contract(CONTRACT_ADDRESS, TipMeABI.abi, signer);
      setContract(tipMeContract);

      const managerAddr = await tipMeContract.manager();
      const userAddr = await signer.getAddress();
      setIsManager(managerAddr.toLowerCase() === userAddr.toLowerCase());

      refreshData(tipMeContract, provider);
    } catch (error) {
      console.error("Error initializing ethers:", error);
    }
  };

  const refreshData = async (activeContract, provider) => {
    try {
      const allTips = await activeContract.getAllTips();
      const formattedTips = allTips.map(t => ({
        sender: t.sender,
        amount: ethers.formatEther(t.amount),
        message: t.message,
        timestamp: Number(t.timestamp)
      })).reverse();
      setTips(formattedTips);

      const contractBalance = await provider.getBalance(CONTRACT_ADDRESS);
      setBalance(ethers.formatEther(contractBalance));
    } catch (error) {
      console.error("Error refreshing data:", error);
    }
  };

  const handleFund = async (e) => {
    e.preventDefault();
    if (!amount || !message) return;
    setIsLoading(true);
    try {
      const tx = await contract.fund(message, { value: ethers.parseEther(amount) });
      await tx.wait();
      setMessage("");
      setAmount("");

      const provider = new ethers.BrowserProvider(window.ethereum);
      refreshData(contract, provider);
    } catch (error) {
      console.error("Funding error:", error);
      alert("Transaction failed! Check console for details.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleWithdraw = async () => {
    setIsLoading(true);
    try {
      const tx = await contract.withdraw();
      await tx.wait();
      const provider = new ethers.BrowserProvider(window.ethereum);
      refreshData(contract, provider);
      alert("Withdrawal successful!");
    } catch (error) {
      console.error("Withdrawal error:", error);
      alert("Withdrawal failed!");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-logo">
          <div className="logo-box">
            <Coins size={24} color="white" />
          </div>
          <h1 className="logo-text">TipMe DApp</h1>
        </div>

        {account ? (
          <div className="wallet-badge">
            <span className="wallet-address">
              {account.substring(0, 6)}...{account.substring(account.length - 4)}
            </span>
            <div className="wallet-icon">
              <Wallet size={16} color="white" />
            </div>
          </div>
        ) : (
          <button onClick={connectWallet} className="btn-primary">
            Connect Wallet
          </button>
        )}
      </nav>

      <main className="main-grid">
        {/* Left Column - Form & Stats */}
        <div className="form-section">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glassmorphism tip-card"
          >
            <h2 className="card-title">
              <Send color="#38bdf8" size={20} />
              Support the Project
            </h2>
            <form onSubmit={handleFund}>
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Send some motivation..."
                  className="form-textarea"
                  rows="3"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Amount (ETH)</label>
                <div className="input-with-icon">
                  <input
                    type="number"
                    step="0.001"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.01"
                    className="form-input"
                  />
                  <Coins className="input-icon" size={18} />
                </div>
              </div>
              <button
                disabled={isLoading || !account}
                className="btn-primary"
                style={{ width: '100%', fontSize: '1.125rem', padding: '1rem' }}
              >
                {!account ? "Connect Wallet First" : isLoading ? "Processing..." : "Send Tip"}
              </button>
            </form>
          </motion.div>

          {/* Stats Cards */}
          <div className="stats-grid">
            <div className="glassmorphism stat-card">
              <TrendingUp color="#f43f5e" size={20} />
              <span className="stat-label">Total Raised</span>
              <span className="stat-value">{balance} ETH</span>
            </div>
            <div className="glassmorphism stat-card">
              <LayoutDashboard color="#38bdf8" size={20} />
              <span className="stat-label">Supporters</span>
              <span className="stat-value">{tips.length}</span>
            </div>
          </div>

          {/* Manager Section */}
          {isManager && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glassmorphism manager-card"
            >
              <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#38bdf8' }}>
                <Download size={18} /> Manager Controls
              </h3>
              <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginBottom: '1rem' }}>You are the contract owner. You can withdraw the total balance of {balance} ETH.</p>
              <button
                onClick={handleWithdraw}
                disabled={isLoading || balance === "0.0"}
                className="btn-primary"
                style={{ width: '100%', background: 'rgba(2, 132, 199, 0.1)', border: '1px solid rgba(2, 132, 199, 0.5)', color: '#38bdf8' }}
              >
                Withdraw Funds
              </button>
            </motion.div>
          )}
        </div>

        {/* Right Column - Dashboard */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="dashboard-title">
            <h2 className="card-title" style={{ margin: 0 }}>
              <MessageSquare color="#f43f5e" size={20} />
              Recent Appreciations
            </h2>
          </div>

          <div className="tips-container">
            {tips.length === 0 ? (
              <div className="glassmorphism empty-state">
                <MessageSquare size={48} className="empty-icon" />
                <p>No tips yet. Be the first to support!</p>
              </div>
            ) : (
              <AnimatePresence>
                {tips.map((tip, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="glassmorphism tip-item"
                  >
                    <div className="tip-header">
                      <div className="sender-info">
                        <div className="avatar">
                          {tip.sender.substring(2, 4).toUpperCase()}
                        </div>
                        <div>
                          <p style={{ fontWeight: 'bold', margin: 0 }}>{tip.sender.substring(0, 6)}...{tip.sender.substring(tip.sender.length - 4)}</p>
                          <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0 }}>{new Date(tip.timestamp * 1000).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="tip-amount">
                        {tip.amount} ETH <ArrowUpRight size={14} />
                      </div>
                    </div>
                    <div className="tip-message-box">
                      <p className="tip-message">"{tip.message}"</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
