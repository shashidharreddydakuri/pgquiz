import type { Player, QuizSession, Quiz } from '../types/quiz';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  updateDoc, 
  onSnapshot, 
  collection, 
  getDocs, 
  deleteDoc,
  runTransaction
} from 'firebase/firestore';

// Define the core Database Adapter interface
export interface IDatabaseAdapter {
  isMock: boolean;
  createSession(pin: string, quiz: Quiz): Promise<void>;
  updateSessionStatus(pin: string, status: QuizSession['status']): Promise<void>;
  nextQuestion(pin: string, index: number): Promise<void>;
  setQuestionActive(pin: string, active: boolean, timerLeft?: number): Promise<void>;
  updateTimer(pin: string, timerLeft: number): Promise<void>;
  subscribeToPlayers(pin: string, callback: (players: Player[]) => void): () => void;
  subscribeToSession(pin: string, callback: (session: QuizSession | null) => void): () => void;
  endSession(pin: string): Promise<void>;
  joinSession(pin: string, player: Omit<Player, 'score' | 'streak' | 'lastAnswerCorrect' | 'lastAnswerTime' | 'answers'>): Promise<void>;
  submitPlayerAnswer(
    pin: string, 
    playerId: string, 
    questionId: string, 
    selectedOption: number, 
    isCorrect: boolean, 
    timeTaken: number, 
    pointsEarned: number
  ): Promise<void>;
  subscribeToMyPlayerState(pin: string, playerId: string, callback: (player: Player | null) => void): () => void;
}

// -----------------------------------------------------------------
// 1. BROADCASTCHANNEL & LOCALSTORAGE MOCK ADAPTER (Zero setup)
// -----------------------------------------------------------------
class LocalMockAdapter implements IDatabaseAdapter {
  isMock = true;
  private channel: BroadcastChannel;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.channel = new BroadcastChannel('pgquiz_realtime_sync');
    this.channel.onmessage = (event) => {
      if (event.data?.type) {
        // Trigger all local listeners when a message arrives from another tab
        this.listeners.forEach(cb => cb());
      }
    };
  }

  private notifyOthers() {
    this.channel.postMessage({ type: 'STATE_CHANGED' });
    this.listeners.forEach(cb => cb());
  }

  // Helper getters/setters for localStorage
  private getSessionData(pin: string): QuizSession | null {
    const data = localStorage.getItem(`session_${pin}`);
    return data ? JSON.parse(data) : null;
  }

  private setSessionData(pin: string, session: QuizSession) {
    localStorage.setItem(`session_${pin}`, JSON.stringify(session));
  }

  private getPlayersData(pin: string): Player[] {
    const data = localStorage.getItem(`players_${pin}`);
    return data ? JSON.parse(data) : [];
  }

  private setPlayersData(pin: string, players: Player[]) {
    localStorage.setItem(`players_${pin}`, JSON.stringify(players));
  }

  async createSession(pin: string, quiz: Quiz): Promise<void> {
    const session: QuizSession = {
      id: pin,
      quizId: quiz.id,
      quizTitle: quiz.title,
      status: 'lobby',
      activeQuestionIndex: 0,
      questionActive: false,
      timerLeft: 0,
      totalQuestions: quiz.questions.length,
      totalPlayers: 0,
      quiz
    };
    this.setSessionData(pin, session);
    this.setPlayersData(pin, []);
    this.notifyOthers();
  }

  async updateSessionStatus(pin: string, status: QuizSession['status']): Promise<void> {
    const session = this.getSessionData(pin);
    if (session) {
      session.status = status;
      if (status === 'question') {
        session.questionActive = true;
      }
      this.setSessionData(pin, session);
      this.notifyOthers();
    }
  }

  async nextQuestion(pin: string, index: number): Promise<void> {
    const session = this.getSessionData(pin);
    if (session) {
      session.activeQuestionIndex = index;
      session.status = 'question';
      session.questionActive = true;
      this.setSessionData(pin, session);
      this.notifyOthers();
    }
  }

  async setQuestionActive(pin: string, active: boolean, timerLeft?: number): Promise<void> {
    const session = this.getSessionData(pin);
    if (session) {
      session.questionActive = active;
      if (timerLeft !== undefined) {
        session.timerLeft = timerLeft;
      }
      this.setSessionData(pin, session);
      this.notifyOthers();
    }
  }

  async updateTimer(pin: string, timerLeft: number): Promise<void> {
    const session = this.getSessionData(pin);
    if (session) {
      session.timerLeft = timerLeft;
      this.setSessionData(pin, session);
      this.notifyOthers();
    }
  }

  async endSession(pin: string): Promise<void> {
    localStorage.removeItem(`session_${pin}`);
    localStorage.removeItem(`players_${pin}`);
    this.notifyOthers();
  }

  async joinSession(
    pin: string, 
    playerInput: Omit<Player, 'score' | 'streak' | 'lastAnswerCorrect' | 'lastAnswerTime' | 'answers'>
  ): Promise<void> {
    const players = this.getPlayersData(pin);
    
    // Avoid double joins
    if (players.some(p => p.id === playerInput.id)) return;

    const newPlayer: Player = {
      ...playerInput,
      score: 0,
      streak: 0,
      lastAnswerCorrect: null,
      lastAnswerTime: null,
      answers: {}
    };

    players.push(newPlayer);
    this.setPlayersData(pin, players);

    // Update player count in session
    const session = this.getSessionData(pin);
    if (session) {
      session.totalPlayers = players.length;
      this.setSessionData(pin, session);
    }

    this.notifyOthers();
  }

  async submitPlayerAnswer(
    pin: string, 
    playerId: string, 
    questionId: string, 
    selectedOption: number, 
    isCorrect: boolean, 
    timeTaken: number, 
    pointsEarned: number
  ): Promise<void> {
    const players = this.getPlayersData(pin);
    const pIndex = players.findIndex(p => p.id === playerId);
    
    if (pIndex !== -1) {
      const player = players[pIndex];
      
      // Update answers object
      player.answers[questionId] = {
        selectedOption,
        isCorrect,
        timeTaken,
        pointsEarned
      };

      // Recalculate score and streaks
      player.score += pointsEarned;
      if (isCorrect) {
        player.streak += 1;
        player.lastAnswerCorrect = true;
      } else {
        player.streak = 0;
        player.lastAnswerCorrect = false;
      }
      player.lastAnswerTime = timeTaken;

      players[pIndex] = player;
      this.setPlayersData(pin, players);
      this.notifyOthers();
    }
  }

  subscribeToPlayers(pin: string, callback: (players: Player[]) => void): () => void {
    const trigger = () => {
      const players = this.getPlayersData(pin);
      callback(players);
    };

    trigger(); // immediate invocation
    this.listeners.add(trigger);

    return () => {
      this.listeners.delete(trigger);
    };
  }

  subscribeToSession(pin: string, callback: (session: QuizSession | null) => void): () => void {
    const trigger = () => {
      const session = this.getSessionData(pin);
      callback(session);
    };

    trigger(); // immediate invocation
    this.listeners.add(trigger);

    return () => {
      this.listeners.delete(trigger);
    };
  }

  subscribeToMyPlayerState(pin: string, playerId: string, callback: (player: Player | null) => void): () => void {
    const trigger = () => {
      const players = this.getPlayersData(pin);
      const player = players.find(p => p.id === playerId) || null;
      callback(player);
    };

    trigger();
    this.listeners.add(trigger);

    return () => {
      this.listeners.delete(trigger);
    };
  }
}

// -----------------------------------------------------------------
// 2. FIREBASE FIRESTORE ADAPTER (Production multiplayer)
// -----------------------------------------------------------------
class FirebaseAdapter implements IDatabaseAdapter {
  isMock = false;
  private db: any;

  constructor(config: any) {
    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    this.db = getFirestore(app);
  }

  async createSession(pin: string, quiz: Quiz): Promise<void> {
    const sessionRef = doc(this.db, 'sessions', pin);
    const session: QuizSession = {
      id: pin,
      quizId: quiz.id,
      quizTitle: quiz.title,
      status: 'lobby',
      activeQuestionIndex: 0,
      questionActive: false,
      timerLeft: 0,
      totalQuestions: quiz.questions.length,
      totalPlayers: 0,
      quiz
    };

    await setDoc(sessionRef, session);

    // Delete any old players collection in this slot
    const playersColRef = collection(this.db, 'sessions', pin, 'players');
    const oldPlayers = await getDocs(playersColRef);
    for (const d of oldPlayers.docs) {
      await deleteDoc(d.ref);
    }
  }

  async updateSessionStatus(pin: string, status: QuizSession['status']): Promise<void> {
    const sessionRef = doc(this.db, 'sessions', pin);
    const updates: Partial<QuizSession> = { status };
    if (status === 'question') {
      updates.questionActive = true;
    }
    await updateDoc(sessionRef, updates);
  }

  async nextQuestion(pin: string, index: number): Promise<void> {
    const sessionRef = doc(this.db, 'sessions', pin);
    await updateDoc(sessionRef, {
      activeQuestionIndex: index,
      status: 'question',
      questionActive: true
    });
  }

  async setQuestionActive(pin: string, active: boolean, timerLeft?: number): Promise<void> {
    const sessionRef = doc(this.db, 'sessions', pin);
    const updates: any = { questionActive: active };
    if (timerLeft !== undefined) {
      updates.timerLeft = timerLeft;
    }
    await updateDoc(sessionRef, updates);
  }

  async updateTimer(pin: string, timerLeft: number): Promise<void> {
    const sessionRef = doc(this.db, 'sessions', pin);
    await updateDoc(sessionRef, { timerLeft });
  }

  async endSession(pin: string): Promise<void> {
    const sessionRef = doc(this.db, 'sessions', pin);
    await deleteDoc(sessionRef);
  }

  async joinSession(
    pin: string, 
    playerInput: Omit<Player, 'score' | 'streak' | 'lastAnswerCorrect' | 'lastAnswerTime' | 'answers'>
  ): Promise<void> {
    const playerRef = doc(this.db, 'sessions', pin, 'players', playerInput.id);
    const newPlayer: Player = {
      ...playerInput,
      score: 0,
      streak: 0,
      lastAnswerCorrect: null,
      lastAnswerTime: null,
      answers: {}
    };

    await setDoc(playerRef, newPlayer);
  }

  async submitPlayerAnswer(
    pin: string, 
    playerId: string, 
    questionId: string, 
    selectedOption: number, 
    isCorrect: boolean, 
    timeTaken: number, 
    pointsEarned: number
  ): Promise<void> {
    const playerRef = doc(this.db, 'sessions', pin, 'players', playerId);

    await runTransaction(this.db, async (transaction) => {
      const playerDoc = await transaction.get(playerRef);
      if (!playerDoc.exists()) return;

      const player = playerDoc.data() as Player;
      
      const newAnswers = { ...player.answers };
      newAnswers[questionId] = {
        selectedOption,
        isCorrect,
        timeTaken,
        pointsEarned
      };

      const newScore = player.score + pointsEarned;
      const newStreak = isCorrect ? player.streak + 1 : 0;

      transaction.update(playerRef, {
        answers: newAnswers,
        score: newScore,
        streak: newStreak,
        lastAnswerCorrect: isCorrect,
        lastAnswerTime: timeTaken
      });
    });
  }

  subscribeToPlayers(pin: string, callback: (players: Player[]) => void): () => void {
    const playersColRef = collection(this.db, 'sessions', pin, 'players');
    return onSnapshot(playersColRef, (snapshot) => {
      const players: Player[] = [];
      snapshot.forEach((docSnap) => {
        players.push(docSnap.data() as Player);
      });
      // Sort players by score descending
      players.sort((a, b) => b.score - a.score);
      callback(players);
    });
  }

  subscribeToSession(pin: string, callback: (session: QuizSession | null) => void): () => void {
    const sessionRef = doc(this.db, 'sessions', pin);
    return onSnapshot(sessionRef, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as QuizSession);
      } else {
        callback(null);
      }
    });
  }

  subscribeToMyPlayerState(pin: string, playerId: string, callback: (player: Player | null) => void): () => void {
    const playerRef = doc(this.db, 'sessions', pin, 'players', playerId);
    return onSnapshot(playerRef, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as Player);
      } else {
        callback(null);
      }
    });
  }
}

// -----------------------------------------------------------------
// 3. EXPORT INITIALIZATION FUNCTION
// -----------------------------------------------------------------
export function getDbAdapter(): IDatabaseAdapter {
  // Check LocalStorage first
  const localConfigStr = localStorage.getItem('pgquiz_firebase_config');
  if (localConfigStr) {
    try {
      const config = JSON.parse(localConfigStr);
      if (config.apiKey && config.projectId) {
        console.log("🔥 Initializing production Firebase adapter from LocalStorage.");
        return new FirebaseAdapter(config);
      }
    } catch (e) {
      console.error("Failed to parse Firebase config from localStorage", e);
    }
  }

  // Check Environment Variables
  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const envProjId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (envApiKey && envProjId) {
    const config = {
      apiKey: envApiKey,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: envProjId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID
    };
    console.log("🔥 Initializing production Firebase adapter from environment variables.");
    return new FirebaseAdapter(config);
  }

  // Default Fallback
  console.log("🟢 Initializing local Sandbox Mock adapter (tab-to-tab sync active).");
  return new LocalMockAdapter();
}
