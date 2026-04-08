import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import Footer from './Footer';
import { resolveUsername } from './services/dashService';

const MAX_PARTICIPANTS = 6;

function UsernameInput({ index, value, status, resolvedAddress, onChange }) {
  const borderColor =
    status === 'resolved' ? '#1D9E75'
    : status === 'error'  ? '#E24B4A'
    : '#D1D5DB';

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <span style={{
          position: 'absolute', left: 10,
          color: '#6B7280', fontSize: 15, pointerEvents: 'none'
        }}>@</span>

        <input
          type="text"
          value={value}
          onChange={e => onChange(index, e.target.value)}
          placeholder="username"
          style={{
            paddingLeft: 26, paddingRight: 36, paddingTop: 8, paddingBottom: 8,
            border: `1px solid ${borderColor}`,
            borderRadius: 8, fontSize: 14, width: '100%',
            outline: 'none', transition: 'border-color 0.15s',
            fontFamily: 'inherit',
          }}
        />

        <span style={{
          position: 'absolute', right: 10, fontSize: 14,
          color: status === 'resolved' ? '#1D9E75' : '#E24B4A'
        }}>
          {status === 'resolving' && '⏳'}
          {status === 'resolved'  && '✓'}
          {status === 'error'     && '✗'}
        </span>
      </div>

      {status === 'resolved' && resolvedAddress && (
        <div style={{ fontSize: 11, color: '#1D9E75', paddingLeft: 4, marginTop: 2 }}>
          {resolvedAddress.slice(0, 10)}…{resolvedAddress.slice(-6)}
        </div>
      )}
      {status === 'error' && (
        <div style={{ fontSize: 11, color: '#E24B4A', paddingLeft: 4, marginTop: 2 }}>
          Username not found
        </div>
      )}
    </div>
  );
}

// ✅ NEW DAY 2: Pay with Dash button
function PayButton({ amount, currency }) {
  const [status, setStatus] = useState('idle'); // idle | paying | paid | error

  const handlePay = async () => {
    setStatus('paying');
    try {
      // Mock — Day 3 replaces this with real dashService.sendPayment()
      await new Promise(res => setTimeout(res, 1500));
      setStatus('paid');
    } catch {
      setStatus('error');
    }
  };

  if (status === 'paid') {
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        color: '#1D9E75', fontWeight: 700, fontSize: 14
      }}>
        <span style={{ fontSize: 18 }}>✓</span> Sent!
      </span>
    );
  }

  return (
    <button
      onClick={handlePay}
      disabled={status === 'paying'}
      style={{
        background: status === 'paying' ? '#9CA3AF' : '#1BA2F6',
        color: 'white',
        border: 'none',
        borderRadius: 8,
        padding: '6px 14px',
        fontWeight: 700,
        fontSize: 13,
        cursor: status === 'paying' ? 'not-allowed' : 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        transition: 'background 0.2s',
        whiteSpace: 'nowrap',
      }}
    >
      {status === 'paying' ? (
        <>
          <span style={{
            width: 12, height: 12,
            border: '2px solid white',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            display: 'inline-block',
            animation: 'spin 0.7s linear infinite'
          }} />
          Sending…
        </>
      ) : (
        <>⚡ Pay {currency}{amount.toFixed(2)}</>
      )}
    </button>
  );
}

function App() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState(null);
  const [splitResult, setSplitResult] = useState(null);
  const [currency, setCurrency] = useState('$');
  const [checkboxClicked, setCheckboxClicked] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const backendUrl = process.env.REACT_APP_BACKEND_URL;

  const [participants, setParticipants] = useState([
    { username: '', status: 'idle', resolvedAddress: null },
    { username: '', status: 'idle', resolvedAddress: null },
  ]);

  const selectedNames = participants
    .filter(p => p.status === 'resolved')
    .map(p => p.username);

  const handleUsernameChange = async (index, raw) => {
    const updated = [...participants];
    updated[index] = { username: raw, status: 'idle', resolvedAddress: null };
    setParticipants(updated);

    const clean = raw.replace('@', '').trim();
    if (clean.length < 3) return;

    updated[index].status = 'resolving';
    setParticipants([...updated]);

    try {
      const result = await resolveUsername(clean);
      updated[index] = { username: clean, status: 'resolved', resolvedAddress: result.address };
    } catch {
      updated[index] = { username: clean, status: 'error', resolvedAddress: null };
    }
    setParticipants([...updated]);
  };

  const handleAddParticipant = () => {
    if (participants.length >= MAX_PARTICIPANTS) return;
    setParticipants([...participants, { username: '', status: 'idle', resolvedAddress: null }]);
  };

  const handleRemoveParticipant = (index) => {
    if (participants.length <= 2) return;
    setParticipants(participants.filter((_, i) => i !== index));
  };

  useEffect(() => {
    const handleEnterKey = (event) => {
      if (event.key === 'Enter') {
        const resolvedCount = participants.filter(p => p.status === 'resolved').length;
        if (file && resolvedCount >= 2 && !items) handleGo();
        else if (checkboxClicked && items) handleSplitCalculation();
      }
    };
    window.addEventListener('keydown', handleEnterKey);
    return () => window.removeEventListener('keydown', handleEnterKey);
  }, [file, participants, items, checkboxClicked]);

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const handleTest = async () => {
    try {
      const res = await axios.post('http://localhost:3001/parse-bill');
      console.log('✅ Backend response:', res.data);
    } catch (err) {
      console.error('❌ Error:', err);
    }
  };

  const handleGo = async () => {
    const resolvedCount = participants.filter(p => p.status === 'resolved').length;
    if (!file) { setModalMessage('Please upload a bill image first.'); return; }
    if (resolvedCount < 2) { setModalMessage('Please add at least 2 valid @usernames.'); return; }

    setLoading(true);
    const formData = new FormData();
    formData.append('bill', file);

    try {
      const result = await axios.post(`${backendUrl}/upload-bill`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setItems(result.data.items.map(item => ({ ...item, selected: [] })));
      setSplitResult(null);
      setCheckboxClicked(false);
      setCurrency(result.data.currency === 'INR' ? '₹' : '$');
    } catch (error) {
      console.error('Error:', error);
      setModalMessage('Failed to process the document.');
    }
    setLoading(false);
  };

  const handleEditPrice = (index) => {
    const newPrice = prompt('Enter the new price:', items[index].price);
    if (newPrice) {
      const updated = [...items];
      updated[index].price = parseFloat(newPrice);
      setItems(updated);
    }
  };

  const handleAddItem = () => {
    const itemName = prompt('Enter item name:');
    const itemPrice = prompt('Enter item price:');
    if (itemName && itemPrice) {
      setItems([...items, { item: itemName, price: parseFloat(itemPrice), selected: [] }]);
    }
  };

  const handleRemoveItem = (index) => setItems(items.filter((_, i) => i !== index));

  const handleCheckboxChange = (index, name) => {
    setCheckboxClicked(true);
    const updated = [...items];
    if (updated[index].selected.includes(name)) {
      updated[index].selected = updated[index].selected.filter(n => n !== name);
    } else {
      updated[index].selected.push(name);
    }
    setItems(updated);
  };

  const handleSelectAllChange = (index, checked) => {
    const updated = [...items];
    updated[index].selected = checked ? [...selectedNames] : [];
    setItems(updated);
  };

  const handleSplitCalculation = () => {
    const totalPerPerson = {};
    selectedNames.forEach(name => (totalPerPerson[name] = 0));
    items.forEach(item => {
      const people = item.selected || [];
      const splitCost = item.price / people.length;
      people.forEach(name => { totalPerPerson[name] += splitCost; });
    });
    setSplitResult(totalPerPerson);
    setTimeout(() => {
      document.getElementById('split-result')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const total = items ? items.reduce((acc, item) => acc + item.price, 0) : 0;
  const allItemsSelected = items && items.every(item => item.selected.length > 0);
  const canGo = file && participants.filter(p => p.status === 'resolved').length >= 2;

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-green-100 flex flex-col items-center py-8">
      <h1 className="text-5xl font-bold text-teal-600 mb-8 tracking-wide">
        Smart<span className="text-green-500">Bill</span> Splitter
      </h1>

      {modalMessage && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-red-500 text-white px-4 py-2 rounded shadow-md z-50">
          {modalMessage}
          <button onClick={() => setModalMessage('')} className="ml-4 text-white underline">Close</button>
        </div>
      )}

      <div className="w-full max-w-md bg-white p-6 rounded-lg shadow-lg mb-6">

        <h2 className="text-lg font-semibold mb-4 text-gray-700">Step 1: Upload Bill Image</h2>
        <input type="file" onChange={handleFileChange} className="block w-full mb-4 border p-2 rounded" />

        <h2 className="text-lg font-semibold mb-2 text-gray-700">Step 2: Add Participants</h2>
        <p className="text-xs text-gray-400 mb-3">Enter Dash usernames — they resolve automatically</p>

        {participants.map((p, index) => (
          <div key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
            <div style={{ flex: 1 }}>
              <UsernameInput
                index={index}
                value={p.username}
                status={p.status}
                resolvedAddress={p.resolvedAddress}
                onChange={handleUsernameChange}
              />
            </div>
            {participants.length > 2 && (
              <button
                onClick={() => handleRemoveParticipant(index)}
                style={{
                  marginTop: 8, color: '#E24B4A', fontSize: 18,
                  background: 'none', border: 'none', cursor: 'pointer', lineHeight: 1
                }}
              >×</button>
            )}
          </div>
        ))}

        {participants.length < MAX_PARTICIPANTS && (
          <button
            onClick={handleAddParticipant}
            className="text-sm text-teal-600 underline mb-4 mt-1"
          >
            + Add person
          </button>
        )}

        <button
          onClick={handleGo}
          disabled={loading || !canGo}
          className={`w-full py-2 mt-2 ${canGo ? 'bg-lime-600 hover:bg-lime-900' : 'bg-gray-400'} text-white font-semibold rounded-md transition`}
        >
          {loading ? 'Processing...' : 'Go'}
        </button>

        <button
          onClick={handleTest}
          className="w-full mt-3 py-2 bg-blue-500 text-white font-semibold rounded-md hover:bg-blue-700 transition"
        >
          Test Backend
        </button>
      </div>

      {items && (
        <div id="items-section" className="w-full max-w-4xl bg-white p-6 rounded-lg shadow-lg mb-6">
          <h2 className="text-2xl font-semibold mb-4 text-center text-gray-800">Bill Items and Payers</h2>
          <div className="text-sm text-gray-500 text-center mb-2 font-bold">Scroll Right and Down to view all items and payers</div>

          <div className="overflow-x-auto overflow-y-auto max-h-[400px] scroll-container">
            <table className="min-w-full border border-gray-300 rounded-lg text-center">
              <thead className="sticky top-0 bg-green-100 z-10">
                <tr className="text-green-800">
                  <th className="p-2 font-semibold min-w-[150px]">Item</th>
                  <th className="p-2 font-semibold min-w-[75px]">Price</th>
                  <th className="p-2 font-semibold">Select All</th>
                  {selectedNames.map(name => (
                    <th key={name} className="p-2 font-semibold min-w-[100px]">@{name}</th>
                  ))}
                  <th className="p-2 font-semibold text-right">Edit</th>
                  <th className="p-2 font-semibold text-right">Remove</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={index} className="border-b hover:bg-gray-100 transition">
                    <td className="p-2 text-gray-700 break-words">{item.item}</td>
                    <td className="p-2 text-gray-700">{currency}{item.price.toFixed(2)}</td>
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={item.selected.length === selectedNames.length}
                        onChange={e => handleSelectAllChange(index, e.target.checked)}
                        className="accent-purple-500"
                      />
                    </td>
                    {selectedNames.map(name => (
                      <td key={`${index}-${name}`} className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={item.selected.includes(name)}
                          onChange={() => handleCheckboxChange(index, name)}
                          className="accent-purple-500"
                        />
                      </td>
                    ))}
                    <td className="p-2 text-right">
                      <button onClick={() => handleEditPrice(index)} className="text-blue-600 font-medium hover:text-blue-800 transition underline">Edit</button>
                    </td>
                    <td className="p-2 text-right">
                      <button onClick={() => handleRemoveItem(index)} className="text-red-600 font-medium hover:text-red-800 transition underline">Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end mt-4">
            <button onClick={handleAddItem} className="py-2 px-4 bg-green-500 text-white rounded-md hover:bg-green-600 transition">Add Item</button>
          </div>
          <div className="text-center mt-4">
            <h3 className="text-lg font-semibold">Total: <span className="text-green-600">{currency}{total.toFixed(2)}</span></h3>
            <button
              onClick={handleSplitCalculation}
              disabled={!allItemsSelected}
              className={`m-4 py-2 px-8 ${allItemsSelected ? 'bg-lime-600 hover:bg-lime-900' : 'bg-gray-400'} text-white font-semibold rounded-md transition`}
            >
              Calculate
            </button>
          </div>
        </div>
      )}

      {/* ✅ Split result — PayButton now live */}
      {splitResult && (
        <div id="split-result" className="w-full max-w-sm bg-white p-4 rounded-lg shadow-lg mt-6 px-20">
          <h2 className="text-2xl font-semibold mb-4 text-green-700 text-center">Split Per Person</h2>
          <ul className="divide-y divide-gray-200">
            {Object.entries(splitResult).map(([name, amount]) => (
              <li key={name} className="py-3 flex justify-between items-center gap-x-4">
                <strong className="text-gray-700 text-lg">@{name}</strong>
                <span className="text-gray-700 text-lg font-bold">{currency}{amount.toFixed(2)}</span>
                <PayButton amount={amount} currency={currency} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default App;