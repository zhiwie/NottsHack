// dashService.js — MOCK VERSION (Day 1)
// Person 2 will replace this file on Day 3 with real Dash SDK calls.
// The function names, parameters, and return shapes NEVER change.
// Your UI code imports these and works identically with real or mock.

const MOCK_DELAY = 800; // fake network delay in ms

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// -------------------------------------------------------------------
// 1. resolveUsername(@username → Dash address)
//    Called when user types an @username in the split UI
//    Returns: { username, address }
//    Throws:  if username not found
// -------------------------------------------------------------------
export async function resolveUsername(username) {
  await wait(MOCK_DELAY);

  // Simulate a "not found" for unknown usernames
  const mockUsers = {
    alice:   "Xabc123def456ghi789jkl000aaa111bbb",
    bob:     "Xdef456ghi789jkl000abc123ccc222ddd",
    charlie: "Xghi789jkl000abc123def456eee333fff",
    dave:    "Xjkl000abc123def456ghi789ggg444hhh",
  };

  const lower = username.toLowerCase().replace("@", "");
  if (!mockUsers[lower]) {
    throw new Error(`Username @${lower} not found on Dash network`);
  }

  return {
    username: lower,
    address: mockUsers[lower],
  };
}

// -------------------------------------------------------------------
// 2. sendPayment(username, amountInDash)
//    Called when user hits "Pay with Dash" for one person
//    Returns: { txId, username, amount, confirmedAt }
//    Throws:  on payment failure
// -------------------------------------------------------------------
export async function sendPayment(username, amountInDash) {
  await wait(1200); // slightly longer — feels like a real tx

  // Simulate occasional failure (comment out if annoying during dev)
  // if (Math.random() < 0.1) throw new Error("Transaction failed");

  return {
    txId: `mock_tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    username,
    amount: amountInDash,
    confirmedAt: new Date().toISOString(),
  };
}

// -------------------------------------------------------------------
// 3. saveSplit(splitData)
//    Called after all payments are done — saves the split to Dash Drive
//    Returns: { documentId, savedAt }
//    Throws:  on Drive write failure
// -------------------------------------------------------------------
export async function saveSplit(splitData) {
  await wait(MOCK_DELAY);

  console.log("[MOCK] Saving split to Dash Drive:", splitData);

  return {
    documentId: `mock_doc_${Date.now()}`,
    savedAt: new Date().toISOString(),
  };
}

// -------------------------------------------------------------------
// 4. getSplitHistory()
//    Optional — fetch past splits from Dash Drive
//    Returns: [{ documentId, savedAt, participants, total }]
// -------------------------------------------------------------------
export async function getSplitHistory() {
  await wait(MOCK_DELAY);

  return [
    {
      documentId: "mock_doc_001",
      savedAt: "2025-04-01T10:00:00Z",
      participants: ["alice", "bob"],
      total: 45.50,
    },
    {
      documentId: "mock_doc_002",
      savedAt: "2025-04-02T18:30:00Z",
      participants: ["charlie", "dave", "alice"],
      total: 120.00,
    },
  ];
}
