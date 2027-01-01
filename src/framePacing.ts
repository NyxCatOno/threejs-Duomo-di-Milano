// Consecutive presentation opportunities only. Never use the clamped physics delta here.
export class FramePacing {
  private readonly values = new Float64Array(60);
  private size = 0;
  private cursor = 0;
  private previous = NaN;

  reset() {
    this.size = 0;
    this.cursor = 0;
    this.previous = NaN;
  }

  sample(time: number) {
    const interval = time - this.previous;
    this.previous = time;
    if (!(interval > 0)) return;
    this.values[this.cursor] = interval;
    this.cursor = (this.cursor + 1) % this.values.length;
    this.size = Math.min(this.values.length, this.size + 1);
  }

  read() {
    let worst = 0;
    let late = 0;
    for (let i = 0; i < this.size; i += 1) {
      const span = this.values[i];
      worst = Math.max(worst, span);
      if (span > 1000 / 60) late += 1;
    }
    return { frames: this.size, worst, late };
  }
}
