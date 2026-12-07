// match.js — the match itself: its state machine (title, kickoff, play, goal,
// full time), the clock that counts up to full time, goals, and who kicks off.
// The match owns the score and the ball's goal-line checks.
import { BALL, GOAL_CELEBRATION_SECONDS, KICKOFF_COUNTDOWN_SECONDS, MATCH_LENGTH_SECONDS, PITCH } from './config.js';
import { goalMouth } from './pitch.js';
import { resetToKickoff } from './players.js';

export const MATCH_STATES = ['title', 'kickoff', 'play', 'goal', 'fulltime'];

export class Match {
  constructor(teams, ball, sounds) {
    this.teams = teams;
    this.ball = ball;
    this.sounds = sounds;
    this.state = 'title';
    this.clock = 0; // seconds of play elapsed
    this.scores = { home: 0, away: 0 };
    this.stateTimer = 0;
    this.lastGoalTeam = null;
    this.goalScorer = null;
    this.kickoffTeam = 'home';
    this.shots = { home: 0, away: 0 };
    this.goalFlash = 0; // crowd excitement, 0..1
  }

  get homeTeam() { return this.teams.find((t) => t.key === 'home'); }
  get awayTeam() { return this.teams.find((t) => t.key === 'away'); }

  clockText() {
    const total = Math.floor(this.clock);
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  startMatch() {
    this.state = 'kickoff';
    this.stateTimer = KICKOFF_COUNTDOWN_SECONDS;
    this.clock = 0;
    this.scores = { home: 0, away: 0 };
    this.shots = { home: 0, away: 0 };
    this.lastGoalTeam = null;
    this.kickoffTeam = 'home';
    resetToKickoff(this.teams, 'home');
    this.ball.resetToCentre();
    this.ball.owner = this.homeTeam.players.find((p) => p.role === 'FW');
    this.sounds.playWhistle(1);
  }

  // A goal was scored by `teamKey`: celebrate, then kick off again.
  scoreGoal(teamKey, scorer) {
    this.scores[teamKey] += 1;
    this.lastGoalTeam = teamKey;
    this.goalScorer = scorer;
    this.state = 'goal';
    this.stateTimer = GOAL_CELEBRATION_SECONDS;
    this.goalFlash = 1;
    this.sounds.playCheer();
    this.sounds.playWhistle(1);
  }

  endMatch() {
    this.state = 'fulltime';
    this.stateTimer = 0;
    this.ball.owner = null;
    this.sounds.playWhistle(3);
  }

  update(dt) {
    this.goalFlash = Math.max(0, this.goalFlash - dt * 0.25);
    if (this.state === 'kickoff') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'play';
      return;
    }
    if (this.state === 'goal') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.kickoffTeam = this.lastGoalTeam === 'home' ? 'away' : 'home';
        resetToKickoff(this.teams, this.kickoffTeam);
        this.ball.resetToCentre();
        const kicker = this.teams.find((t) => t.key === this.kickoffTeam);
        this.ball.owner = kicker.players.find((p) => p.role === 'FW');
        this.state = 'kickoff';
        this.stateTimer = KICKOFF_COUNTDOWN_SECONDS;
      }
      return;
    }
    if (this.state !== 'play') return;
    this.clock += dt;
    this.checkGoalLine();
    if (this.clock >= MATCH_LENGTH_SECONDS) {
      this.clock = MATCH_LENGTH_SECONDS;
      this.endMatch();
    }
  }

  // The ball crossed a goal line inside the mouth and under the bar: a goal.
  checkGoalLine() {
    if (this.ball.owner || this.ball.z > BALL.maxShotHeight) return;
    const leftMouth = goalMouth('left');
    const rightMouth = goalMouth('right');
    if (this.ball.x <= PITCH.x + BALL.radius && this.ball.y > leftMouth.top && this.ball.y < leftMouth.bottom) {
      this.scoreGoal('away', this.ball.lastTouch);
    } else if (this.ball.x >= PITCH.x + PITCH.width - BALL.radius && this.ball.y > rightMouth.top && this.ball.y < rightMouth.bottom) {
      this.scoreGoal('home', this.ball.lastTouch);
    }
  }

  // Who is the controlled player: the nearest of the home team's outfielders to
  // the ball (the goalkeeper is never user-controlled).
  controlledPlayer() {
    let best = null;
    let bestDist = Infinity;
    for (const player of this.homeTeam.players) {
      if (player.role === 'GK') continue;
      const d = player.distanceTo(this.ball.x, this.ball.y);
      if (d < bestDist) { bestDist = d; best = player; }
    }
    return best;
  }

  leaderText() {
    if (this.scores.home === this.scores.away) return 'Level at full time — honours shared';
    const winner = this.scores.home > this.scores.away ? this.homeTeam : this.awayTeam;
    return `${winner.name} take the match`;
  }
}
