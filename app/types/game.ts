export interface PlayerUIState {
  hp: number;
  hpMax: number;
  mp: number;
  mpMax: number;
  gold: number;
  level: number;
  avatar: string;
}

export interface NarrativeMessage {
  id: string;
  text: string;
  speaker?: string;
}

export interface CombatUIState {
  visible: boolean;
  enemyName: string;
  enemyHp: number;
  playerHp: number;
}
