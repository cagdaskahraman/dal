/**
 * Üfleme ölçer. Mikrofona üfleyince gürültü tabanının çok üstünde, düzensiz bir uğultu oluşur.
 * Yalnız ses düzeyi hesaplanır: ses kaydedilmez, saklanmaz, gönderilmez.
 */
export class BlowMeter {
  private floor = 0.01;
  private held = 0;
  private smooth = 0;

  /** Bir ses karesi ve süresi (sn) verilir, 0-1 üfleme gücü döner. */
  push(frame: Float32Array, dt: number): number {
    let sum = 0;
    for (const v of frame) sum += v * v;
    const rms = Math.sqrt(sum / Math.max(1, frame.length));
    const gate = Math.max(0.028, this.floor * 3.2);
    const on = rms > gate;
    // Taban sessizlikte çabuk, gürültüde çok yavaş öğrenir: uzun üfleme "sessizlik" sayılmasın
    this.floor += (rms - this.floor) * Math.min(1, dt * (rms < this.floor ? 4 : on ? 0.02 : 0.5));
    // Tek bir tıkırtı üfleme sayılmasın
    this.held = on ? this.held + dt : 0;
    const raw = this.held > 0.12 ? Math.min(1, 0.35 + (rms - gate) / 0.18) : 0;
    this.smooth += (raw - this.smooth) * Math.min(1, dt * 9);
    return this.smooth < 0.02 ? 0 : this.smooth;
  }
}

/** Mikrofonu açar. İzin verilmezse hata fırlatır. Dönen işlev mikrofonu kapatır. */
export async function listenBlow(cb: (level: number) => void): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const ctx = new AudioContext();
  await ctx.resume();
  const an = ctx.createAnalyser();
  an.fftSize = 1024;
  // Hoparlöre bağlanmaz: yankı yapmaz
  ctx.createMediaStreamSource(stream).connect(an);
  const buf = new Float32Array(an.fftSize);
  const meter = new BlowMeter();
  let last = performance.now();
  const id = setInterval(() => {
    const t = performance.now();
    an.getFloatTimeDomainData(buf);
    cb(meter.push(buf, Math.min(0.2, (t - last) / 1000)));
    last = t;
  }, 50);
  return () => {
    clearInterval(id);
    stream.getTracks().forEach((k) => k.stop());
    void ctx.close();
  };
}
