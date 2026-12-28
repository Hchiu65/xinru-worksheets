# 用 Windows 內建中文語音念文字，回傳實際念出的注音；可選擇輸出 MP3
# in.json: [{key, voice, ssml, lead(毫秒), mp3?}]  → out.json: [{key, ph}]
param([string]$In,[string]$Out,[string]$Tmp)
$ErrorActionPreference='Stop'
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @'
using System;using System.Text;using System.IO;using System.Collections;using System.Reflection;using System.Speech.Synthesis;using System.Speech.AudioFormat;
public class ReviewTts{
 static SpeechSynthesizer S; static StringBuilder B=new StringBuilder();
 const BindingFlags BF=BindingFlags.NonPublic|BindingFlags.Public|BindingFlags.Instance|BindingFlags.Static;
 // 雅婷、志威屬於 Windows OneCore 語音，System.Speech 預設看不到；只在這個程式內加進清單，不改系統設定
 static void AddOneCore(SpeechSynthesizer s){ var A=typeof(SpeechSynthesizer).Assembly; var vs=typeof(SpeechSynthesizer).GetProperty("VoiceSynthesizer",BF).GetValue(s,null);
  var list=(IList)vs.GetType().GetField("_installedVoices",BF).GetValue(vs); var cat=A.GetType("System.Speech.Internal.ObjectTokens.ObjectTokenCategory");
  var otc=cat.GetMethod("Create",BF).Invoke(null,new object[]{@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices"});
  var toks=(IEnumerable)cat.GetMethod("FindMatchingTokens",BF).Invoke(otc,new object[]{null,null});
  foreach(var t in toks){ if(t.GetType().GetProperty("Attributes",BF).GetValue(t,null)==null) continue;
   var vi=Activator.CreateInstance(typeof(VoiceInfo),BF,null,new object[]{t},null); list.Add(Activator.CreateInstance(typeof(InstalledVoice),BF,null,new object[]{vs,vi},null)); } }
 public static string Run(string voice,string ssml,string wav,int leadMs){ if(S==null){ S=new SpeechSynthesizer(); AddOneCore(S); S.PhonemeReached+=(o,e)=>B.Append(e.Phoneme); } var s=S; s.SelectVoice(voice); B.Clear();
  var ms=new MemoryStream(); s.SetOutputToAudioStream(ms,new SpeechAudioFormatInfo(22050,AudioBitsPerSample.Sixteen,AudioChannel.Mono));
  var p=s.SpeakSsmlAsync("<speak version='1.0' xml:lang='zh-TW' xmlns='http://www.w3.org/2001/10/synthesis'>"+ssml+"</speak>"); while(!p.IsCompleted) System.Threading.Thread.Sleep(2); System.Threading.Thread.Sleep(15); s.SetOutputToNull();
  if(!String.IsNullOrEmpty(wav)) Write(ms.ToArray(),wav,leadMs); return B.ToString(); }
 // 藍牙耳機沒聲音時會休眠，醒來會吃掉第一個字：開頭加墊音，整段鋪一層幾乎聽不到的底噪，停頓時也不會睡著
 static void Write(byte[] d,string f,int leadMs){ int lead=22050*leadMs/1000,tail=22050*300/1000,n=lead+d.Length/2+tail; var r=new Random(1); double lp=0;
  using(var w=new BinaryWriter(File.Create(f))){ w.Write(Encoding.ASCII.GetBytes("RIFF"));w.Write(36+n*2);w.Write(Encoding.ASCII.GetBytes("WAVEfmt "));w.Write(16);w.Write((short)1);w.Write((short)1);w.Write(22050);w.Write(44100);w.Write((short)2);w.Write((short)16);w.Write(Encoding.ASCII.GetBytes("data"));w.Write(n*2);
   for(int i=0;i<n;i++){ int k=i-lead; int v=(k>=0&&k*2+1<d.Length)?BitConverter.ToInt16(d,k*2):0; lp+=0.15*((r.NextDouble()*2-1)-lp); v+=(int)(lp*120); w.Write((short)Math.Max(-32768,Math.Min(32767,v))); } } }
}
'@
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Media.Transcoding.MediaTranscoder,Windows.Media,ContentType=WindowsRuntime]
$null=[Windows.Media.MediaProperties.MediaEncodingProfile,Windows.Media,ContentType=WindowsRuntime]
$m=[System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask'}
$op=$m|?{$_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'}|select -First 1
$ap=$m|?{$_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1'}|select -First 1
function AwaitOp($o,$t){ $k=$op.MakeGenericMethod($t).Invoke($null,@($o)); $k.Wait(); $k.Result }
function ToMp3($wav,$mp3){
  $dir=Split-Path $mp3; $name=Split-Path $mp3 -Leaf
  $src=AwaitOp ([Windows.Storage.StorageFile]::GetFileFromPathAsync($wav)) ([Windows.Storage.StorageFile])
  $fo=AwaitOp ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($dir)) ([Windows.Storage.StorageFolder])
  $dst=AwaitOp ($fo.CreateFileAsync($name,[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $pr=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
  $pr.Audio=[Windows.Media.MediaProperties.AudioEncodingProperties]::CreateMp3(44100,1,64000)
  $r=AwaitOp ((New-Object Windows.Media.Transcoding.MediaTranscoder).PrepareFileTranscodeAsync($src,$dst,$pr)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if(-not $r.CanTranscode){ throw "無法轉 MP3: $($r.FailureReason)" }
  $ap.MakeGenericMethod([double]).Invoke($null,@($r.TranscodeAsync())).Wait()
}
$jobs=Get-Content $In -Raw -Encoding UTF8|ConvertFrom-Json
$res=foreach($j in $jobs){ $wav=$null; if($j.mp3){ $wav=Join-Path $Tmp "$PID.wav" }
  $ph=[ReviewTts]::Run($j.voice,$j.ssml,$wav,[int]$j.lead); if($j.mp3){ ToMp3 $wav $j.mp3 }
  [pscustomobject]@{key=$j.key;ph=$ph} }
[IO.File]::WriteAllText($Out,(ConvertTo-Json @($res) -Compress),(New-Object Text.UTF8Encoding $false))
