# Records what the default speaker plays (WASAPI loopback on the RENDER endpoint; no microphone is ever opened).
# Stops when the file "<Out>.stop" appears. Writes raw mono float32 to $Out and prints: rate, wall clock (ms) of sample 0.
# -Mute: the speaker is muted meanwhile and put back as it was afterwards (-Keep: it stays muted).
param([string]$Out, [int]$MaxSec = 600, [switch]$Mute, [switch]$Keep)
Add-Type -TypeDefinition @'
using System; using System.IO; using System.Threading; using System.Diagnostics; using System.Runtime.InteropServices;
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator {}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IEnum { int EnumAudioEndpoints(int f, int m, out IntPtr c); int GetDefaultAudioEndpoint(int flow, int role, out IDev d); }
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IDev { int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IClient { int Initialize(int mode, int flags, long dur, long per, IntPtr fmt, IntPtr s); int GetBufferSize(out uint n); int GetStreamLatency(out long l); int GetCurrentPadding(out uint p); int IsFormatSupported(int m, IntPtr f, out IntPtr c); int GetMixFormat(out IntPtr f); int GetDevicePeriod(out long a, out long b); int Start(); int Stop(); int Reset(); int SetEventHandle(IntPtr h); int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface ICapture { int GetBuffer(out IntPtr d, out uint n, out uint flags, out long pos, out long qpc); int ReleaseBuffer(uint n); int GetNextPacketSize(out uint n); }
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IVol { int A(IntPtr p); int B(IntPtr p); int C(out uint n); int D(float f, IntPtr g); int E(float f, IntPtr g); int F(out float f); int G(out float f); int H(uint c, float f, IntPtr g); int I(uint c, float f, IntPtr g); int J(uint c, out float f); int K(uint c, out float f); int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, IntPtr g); int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m); }
public static class Loopback { static void Ok(int hr) { if (hr < 0) Marshal.ThrowExceptionForHR(hr); }
  public static string Run(string file, int maxSec, bool mute, bool keep) {
    IDev dv; Ok(((IEnum)new Enumerator()).GetDefaultAudioEndpoint(0, 0, out dv)); object vo; Guid vid = typeof(IVol).GUID; Ok(dv.Activate(ref vid, 23, IntPtr.Zero, out vo)); IVol vol = (IVol)vo; bool was; float lv; Ok(vol.GetMute(out was)); Ok(vol.G(out lv));
    Console.WriteLine("speaker volume " + (int)Math.Round(lv * 100) + " muted " + was); if (mute) Ok(vol.SetMute(true, IntPtr.Zero));
    try { return Rec(file, maxSec); } finally { if (mute && !keep) vol.SetMute(was, IntPtr.Zero); } }
  static string Rec(string file, int maxSec) {
    IDev dev; Ok(((IEnum)new Enumerator()).GetDefaultAudioEndpoint(0 /* eRender = speaker */, 0, out dev)); object o; Guid ic = typeof(IClient).GUID, cc = typeof(ICapture).GUID; Ok(dev.Activate(ref ic, 23, IntPtr.Zero, out o)); IClient c = (IClient)o;
    IntPtr fmt; Ok(c.GetMixFormat(out fmt)); int ch = Marshal.ReadInt16(fmt, 2), sr = Marshal.ReadInt32(fmt, 4), bits = Marshal.ReadInt16(fmt, 14); if (bits != 32) return "unsupported bits " + bits;
    Ok(c.Initialize(0, 0x00020000 /* LOOPBACK */, 10000000, 0, fmt, IntPtr.Zero)); Ok(c.GetService(ref cc, out o)); ICapture cap = (ICapture)o; float[] all = new float[sr * maxSec]; Ok(c.Start());
    long t0 = (long)(Stopwatch.GetTimestamp() * (1e7 / Stopwatch.Frequency)); long wall = (long)(DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalMilliseconds; Console.WriteLine("ready " + sr + " " + wall); Console.Out.Flush(); long next = -1; int last = 0; float[] tmp = new float[sr * ch];
    while (!File.Exists(file + ".stop")) { Thread.Sleep(10); if ((Stopwatch.GetTimestamp() * (1e7 / Stopwatch.Frequency) - t0) / 1e7 > maxSec - 1) break; uint n; Ok(cap.GetNextPacketSize(out n));
      while (n > 0) { IntPtr d; uint fr, fl; long pos, qpc; Ok(cap.GetBuffer(out d, out fr, out fl, out pos, out qpc)); long at = (long)((qpc - t0) / 1e7 * sr); if (next < 0 || Math.Abs(at - next) > sr / 20) next = Math.Max(0, at); // silence sends no packets: place by clock
        if ((fl & 2) == 0) { Marshal.Copy(d, tmp, 0, (int)fr * ch); for (int i = 0; i < fr; i++) if (next + i < all.Length) all[next + i] = ch > 1 ? (tmp[i * ch] + tmp[i * ch + 1]) / 2 : tmp[i]; } next += fr; last = (int)Math.Min(all.Length, next); Ok(cap.ReleaseBuffer(fr)); Ok(cap.GetNextPacketSize(out n)); } }
    c.Stop(); byte[] b = new byte[last * 4]; Buffer.BlockCopy(all, 0, b, 0, b.Length); File.WriteAllBytes(file, b); return "done " + last; } }
'@
[Loopback]::Run($Out, $MaxSec, [bool]$Mute, [bool]$Keep)
