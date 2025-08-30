import React, { useEffect, useState } from "react";

// HangmanGame.jsx
// Single-file React component (default export) using Tailwind CSS for styling.
// Usage: put this file in your React app (e.g. src/components/HangmanGame.jsx)
// Make sure Tailwind is setup in your project (optional — you can replace classes with plain CSS).

const ALPHABETS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function HangmanGame() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [current, setCurrent] = useState(null); // { Question, Answer }
  const [revealed, setRevealed] = useState([]); // boolean array same length as answer
  const [disabledLetters, setDisabledLetters] = useState(new Set());
  const [lives, setLives] = useState(6);
  const [status, setStatus] = useState("playing"); // playing | won | lost

  // Fetch questions from the provided API
  useEffect(() => {
    async function fetchQuestions() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          "http://codeapi.net.cws18.my-hosting-panel.com/hangman.php"
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        // normalize
        const normalized = data.map((q) => ({
          Question: q.Question,
          Answer: String(q.Answer).trim(),
        }));
        setQuestions(normalized);
        pickRandom(normalized);
      } catch (err) {
        console.error(err);
        setError(
          "Could not fetch questions. Check CORS or API availability in your environment."
        );
      } finally {
        setLoading(false);
      }
    }
    fetchQuestions();
  }, []);

  function pickRandom(list = questions) {
    if (!list || list.length === 0) return;
    const idx = Math.floor(Math.random() * list.length);
    const q = list[idx];
    setCurrent(q);
    const ans = q.Answer;
    const init = Array.from(ans).map((ch) => {
      if (ch === " ") return true; // spaces are revealed
      // treat punctuation (.-' etc) as revealed so player doesn't have to guess them
      if ("'`-.",.includes?.(ch)) return true;
      if (/[^A-Za-z]/.test(ch)) return true;
      return false;
    });
    setRevealed(init);
    setDisabledLetters(new Set());
    setLives(6);
    setStatus("playing");
  }

  // helper to check win condition
  useEffect(() => {
    if (!current) return;
    if (status !== "playing") return;
    // if every non-space char is revealed
    const done = revealed.every(Boolean);
    if (done) setStatus("won");
  }, [revealed, current, status]);

  // handle letter click
  function onLetterClick(letter) {
    if (status !== "playing") return;
    const L = letter.toLowerCase();
    if (disabledLetters.has(letter)) return;

    const ans = current.Answer;
    // reveal all positions where letter matches (case-insensitive)
    const lower = ans.toLowerCase();
    let matched = false;
    const newRevealed = revealed.slice();
    for (let i = 0; i < lower.length; i++) {
      if (lower[i] === L) {
        newRevealed[i] = true;
        matched = true;
      }
    }

    const newDisabled = new Set(disabledLetters);
    newDisabled.add(letter);
    setDisabledLetters(newDisabled);

    if (!matched) {
      const newLives = lives - 1;
      setLives(newLives);
      if (newLives <= 0) {
        setStatus("lost");
      }
    } else {
      setRevealed(newRevealed);
    }
  }

  function revealAnswer() {
    if (!current) return;
    setRevealed(Array.from(current.Answer).map((ch) => true));
  }

  function restart() {
    pickRandom();
  }

  if (loading) return <div className="p-4">Loading questions...</div>;
  if (error)
    return (
      <div className="p-4 text-red-600">
        Error: {error}
        <div className="mt-2">
          (If you see a CORS or network error, run this app from a dev server or use a proxy.)
        </div>
      </div>
    );

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold mb-4">Hangman Game</h2>

      <div className="bg-white dark:bg-gray-800 p-4 rounded shadow-sm">
        <div className="mb-3">
          <div className="text-sm text-gray-500">Question:</div>
          <div className="text-lg font-medium">{current?.Question}</div>
        </div>

        <div className="mb-4">
          <div className="text-sm text-gray-500 mb-2">Answer:</div>
          <div className="flex flex-wrap items-center gap-2">
            {current?.Answer.split("").map((ch, i) => (
              <div
                key={i}
                className="w-8 h-10 flex items-center justify-center border-b-2 text-xl font-semibold"
              >
                {revealed[i] ? ch : "_"}
              </div>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <div className="text-sm text-gray-500 mb-2">Letters:</div>
          <div className="grid grid-cols-13 gap-2">
            {ALPHABETS.map((L) => {
              const disabled = disabledLetters.has(L) || status !== "playing";
              return (
                <button
                  key={L}
                  onClick={() => onLetterClick(L)}
                  disabled={disabled}
                  className={`px-2 py-1 rounded-md border disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {L}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-500">Lives:</div>
            <div className="text-xl font-bold">{lives}</div>
          </div>

          <div className="text-right">
            <div className="text-sm text-gray-500">Status:</div>
            <div className="text-lg font-semibold">
              {status === "playing" && "Playing"}
              {status === "won" && "You won! 🎉"}
              {status === "lost" && "Game over 😞"}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={restart}
            className="px-3 py-2 bg-blue-600 text-white rounded hover:opacity-90"
          >
            Pick Another
          </button>

          <button
            onClick={revealAnswer}
            className="px-3 py-2 border rounded hover:opacity-90"
          >
            Reveal Answer
          </button>
        </div>

        {status === "won" && (
          <div className="mt-4 text-green-700">Congratulations — you have won!</div>
        )}

        {status === "lost" && (
          <div className="mt-4 text-red-700">
            You lost. The answer was: <strong>{current?.Answer}</strong>
          </div>
        )}
      </div>

      <div className="mt-4 text-xs text-gray-500">
        Notes: This component assumes a CORS-enabled API. If you get a CORS error in the
        browser, run a local dev server or proxy the API through your backend.
      </div>
    </div>
  );
}
