// src/App.jsx
import React, { useState, useEffect } from "react";
import { flashcardsData } from "./data/flashcardsData";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
import { Trophy, RefreshCw, Zap, BrainCircuit, ShieldAlert, Eye, EyeOff } from "lucide-react";
import "./App.css";

// Función útil para mezclar arrays
const shuffleArray = (array) => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

// Carga los 10 pares completos
const PAIRS_PER_GAME = 10; 

const prepareGameCards = () => {
  const shuffledData = [...flashcardsData].sort(() => 0.5 - Math.random());
  const selectedPairs = shuffledData.slice(0, PAIRS_PER_GAME);

  const titleCards = selectedPairs.map((pair) => ({
    gameId: `title-${pair.id}`,
    pairId: pair.id,
    type: "title",
    content: pair.title,
    image: pair.image,
    complexity: pair.complexity,
  }));

  const conceptCards = selectedPairs.map((pair) => ({
    gameId: `concept-${pair.id}`,
    pairId: pair.id,
    type: "concept",
    content: pair.concept,
    image: null,
    complexity: pair.complexity,
  }));

  return shuffleArray([...titleCards, ...conceptCards]);
};

// Componente individual de la Carta
const GameCard = ({ card, isFlipped, isMatched, onClick }) => {
  const handleImageError = (e) => {
    // Si la imagen falla, ponemos una imagen genérica educativa de respaldo
    e.target.src = "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?q=80&w=400&auto=format&fit=crop";
  };

  return (
    <motion.div
      className={`card-container ${isMatched ? "matched-glow" : ""}`}
      onClick={onClick}
      whileHover={!isFlipped && !isMatched ? { scale: 1.05, y: -5 } : {}}
      whileTap={!isFlipped && !isMatched ? { scale: 0.95 } : {}}
      layout
    >
      <motion.div
        className="card"
        initial={false}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Dorso */}
        <div className="card-face card-back">
          <div className="card-back-inner">
            <BrainCircuit className="card-logo" size={56} strokeWidth={1.5} />
          </div>
        </div>

        {/* Frente */}
        <div className={`card-face card-front ${card.type}`}>
          <div className="match-id-badge">#{card.pairId}</div>
          {card.type === "title" ? (
            <div className="card-front-content title-layout">
              {card.image && (
                <div className="image-wrapper">
                  <img 
                    src={card.image} 
                    alt={card.content} 
                    className="card-image" 
                    onError={handleImageError} 
                  />
                  <div className="image-overlay"></div>
                </div>
              )}
              <div className="card-title-wrapper">
                <h3 className="card-title">{card.content}</h3>
                <span className={`complexity-badge ${card.complexity?.toLowerCase() || 'easy'}`}>
                  {card.complexity || 'Easy'}
                </span>
              </div>
            </div>
          ) : (
            <div className="card-front-content concept-layout">
              <p className="card-concept">{card.content}</p>
            </div>
          )}

          {isMatched && (
            <motion.div
              className="match-check"
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", bounce: 0.5 }}
            >
              <Zap size={20} color="#fff" fill="#fff" />
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// Componente Principal
export default function App() {
  const [cards, setCards] = useState([]);
  const [flippedIndices, setFlippedIndices] = useState([]);
  const [matchedPairs, setMatchedPairs] = useState([]);
  const [turns, setTurns] = useState(0);
  const [revealAll, setRevealAll] = useState(false);

  // Modos de dificultad
  const [difficulty, setDifficulty] = useState("medium"); // easy, medium, hard
  
  const difficultySettings = {
    easy: { name: "Easy", maxTurns: Infinity, label: "∞ Turns" },
    medium: { name: "Medium", maxTurns: 28, label: "28 Turns" },
    hard: { name: "Hard", maxTurns: 18, label: "18 Turns" },
  };

  const currentMaxTurns = difficultySettings[difficulty].maxTurns;

  // Estados de victoria / derrota
  const isWon = matchedPairs.length === PAIRS_PER_GAME && PAIRS_PER_GAME > 0;
  const isLost = !isWon && turns >= currentMaxTurns;

  useEffect(() => {
    setCards(prepareGameCards());
  }, []);

  // Confetti al ganar
  useEffect(() => {
    if (isWon) {
      const duration = 3 * 1000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#6366f1', '#10b981', '#f43f5e'] });
        confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#6366f1', '#10b981', '#f43f5e'] });

        if (Date.now() < end) requestAnimationFrame(frame);
      };
      frame();
    }
  }, [isWon]);

  // Lógica de coincidencia
  useEffect(() => {
    if (flippedIndices.length === 2) {
      const [firstIndex, secondIndex] = flippedIndices;
      const firstCard = cards[firstIndex];
      const secondCard = cards[secondIndex];

      setTurns((prev) => prev + 1);

      if (firstCard.pairId === secondCard.pairId && firstCard.gameId !== secondCard.gameId) {
        setMatchedPairs((prev) => [...prev, firstCard.pairId]);
        setFlippedIndices([]);
      } else {
        const timer = setTimeout(() => {
          setFlippedIndices([]);
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, [flippedIndices, cards]);

  const handleCardClick = (index) => {
    if (
      isWon || isLost ||
      flippedIndices.includes(index) ||
      matchedPairs.includes(cards[index].pairId) ||
      flippedIndices.length >= 2
    ) {
      return;
    }
    setFlippedIndices((prev) => [...prev, index]);
  };

  const resetGame = (newDifficulty = difficulty) => {
    setDifficulty(newDifficulty);
    setFlippedIndices([]);
    setMatchedPairs([]);
    setTurns(0);
    setRevealAll(false);
    setTimeout(() => {
      setCards(prepareGameCards());
    }, 300);
  };

  return (
    <div className="game-wrapper">
      <motion.header 
        className="game-header"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        
        <p className="subtitle">Case Study Activity: Learning Environments and responsibility</p>
        
        {/* Selector de Dificultad */}
        <div className="difficulty-selector">
          {Object.entries(difficultySettings).map(([key, setting]) => (
            <button 
              key={key}
              className={`diff-btn ${difficulty === key ? 'active' : ''} ${key}`}
              onClick={() => resetGame(key)}
            >
              {setting.name} ({setting.label})
            </button>
          ))}
        </div>

        <div className="stats-bar">
          <div className="stat-box">
            <RefreshCw className="stat-icon" size={20} />
            Turns: 
            <motion.span key={turns} initial={{ scale: 1.5, color: '#10b981' }} animate={{ scale: 1, color: '#fff' }} className="stat-value">
              {turns} {currentMaxTurns !== Infinity && `/ ${currentMaxTurns}`}
            </motion.span>
          </div>
          <div className="stat-box">
            <Trophy className="stat-icon" size={20} />
            Matches: <span className="stat-value">{matchedPairs.length} / {PAIRS_PER_GAME}</span>
          </div>
          <motion.button
            className={`reveal-btn ${revealAll ? 'revealing' : ''}`}
            onClick={() => setRevealAll((prev) => !prev)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {revealAll ? <EyeOff size={18} /> : <Eye size={18} />}
            {revealAll ? 'Hide All' : 'Reveal All'}
          </motion.button>
          <motion.button 
            className="reset-btn" 
            onClick={() => resetGame(difficulty)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <RefreshCw size={18} /> Restart
          </motion.button>
        </div>
      </motion.header>

      <main className="game-grid-container">
        <AnimatePresence>
          {isWon && (
            <motion.div 
              className="game-over-overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            >
              <motion.div className="victory-card won-card" initial={{ scale: 0.8, y: 50 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring" }}>
                <Trophy size={64} className="result-icon won-icon" />
                <h2 className="victory-title">Mastery Achieved!</h2>
                <p className="victory-text">You mapped all {PAIRS_PER_GAME} concepts in just <strong>{turns}</strong> turns.</p>
                <motion.button className="play-again-btn" onClick={() => resetGame(difficulty)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  Play Again
                </motion.button>
              </motion.div>
            </motion.div>
          )}

          {isLost && (
            <motion.div 
              className="game-over-overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            >
              <motion.div className="victory-card lost-card" initial={{ scale: 0.8, y: 50 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring" }}>
                <ShieldAlert size={64} className="result-icon lost-icon" />
                <h2 className="victory-title lost-title">Out of Turns!</h2>
                <p className="victory-text">You ran out of opportunities on <strong>{difficultySettings[difficulty].name}</strong> mode.</p>
                <motion.button className="play-again-btn try-again-btn" onClick={() => resetGame(difficulty)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                  Try Again
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div className="game-grid" layout>
          {cards.map((card, index) => {
            const isFlipped = flippedIndices.includes(index) || isLost || revealAll; // Mostrar todas si pierdes o revealAll activo
            const isMatched = matchedPairs.includes(card.pairId);

            return (
              <GameCard
                key={card.gameId}
                card={card}
                isFlipped={isFlipped || isMatched}
                isMatched={isMatched}
                onClick={() => handleCardClick(index)}
              />
            );
          })}
        </motion.div>
      </main>

      
    </div>
  );
}