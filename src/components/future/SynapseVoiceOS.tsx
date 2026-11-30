import React, { useEffect, useState } from 'react';
import {
  Command,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Eye
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSpeechRecognition } from '../../lib/useSpeechRecognition';
import { cancelActiveSpeech } from '../../lib/liveCoPilotBridge';
import { useVoiceOSController } from '../../hooks/useVoiceOSController';
import { SubjectType } from '../../types';

interface SynapseVoiceOSProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenTutor: (subject?: SubjectType, promptText?: string) => void;
}

const QUICK_CHIPS = [
  'Bật Bảng Tuần Hoàn Mini',
  'Bật Minichat Diễn đàn',
  'Tắt Bảng Tuần Hoàn Mini',
  'Thu nhỏ Minichat Diễn đàn',
  'Mở Mô phỏng & Vẽ Toán',
  'Mở Quang học Raytracing Lí',
  'Mở Mạch Logic & Neural Net',
  'Giải thích định luật khúc xạ Snell'
];

export const SynapseVoiceOS: React.FC<SynapseVoiceOSProps> = ({
  isOpen,
  onClose,
  isDark,
  onToggleTheme,
  onOpenTutor
}) => {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [inputCmd, setInputCmd] = useState('');

  const {
    logs,
    processing,
    ttsEnabled,
    setTtsEnabled,
    visionCoPilot,
    setVisionCoPilot,
    runCommand
  } = useVoiceOSController({
    isDark,
    onToggleTheme,
    onOpenTutor,
    onCloseParent: onClose,
    initialGreeting: true
  });

  const {
    isSupported,
    isListening,
    interimText,
    error: speechError,
    toggleListening,
    stopListening
  } = useSpeechRecognition({
    language,
    continuous: false,
    onFinalTranscript: (transcript, confidence) => {
      void runCommand(transcript, confidence);
    }
  });

  useEffect(() => {
    if (!isOpen && isListening) {
      stopListening();
    }
  }, [isOpen, isListening, stopListening]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-cyan-500/40 bg-slate-950 text-slate-100 shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                isListening
                  ? 'bg-rose-500/20 border-rose-400 voice-os-orb-pulse'
                  : 'bg-cyan-500/15 border-cyan-400/50'
              }`}
            >
              <Command className="w-4 h-4 text-cyan-300" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight flex items-center gap-1.5">
                Synapse Voice OS
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-bold uppercase">
                  Smart Clarify
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                {isEn
                  ? 'Smart intent routing & clarification prompts when speech is unclear'
                  : 'Hiểu ý định tự nhiên, hỏi lại khi chưa nghe rõ & Trả lời kiến thức STEM'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVisionCoPilot((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                visionCoPilot
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
              title={isEn ? 'Live Screen/Canvas Vision Co-Pilot' : 'Mắt Thần quan sát mô phỏng & code trên màn hình'}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Screen Vision' : 'Mắt Thần AI'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !ttsEnabled;
                setTtsEnabled(next);
                if (!next) cancelActiveSpeech();
              }}
              className="p-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title={ttsEnabled ? 'Tắt giọng đọc phản hồi' : 'Bật giọng đọc phản hồi'}
            >
              {ttsEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-rose-600 hover:border-rose-500 text-slate-200 cursor-pointer"
              aria-label="Đóng Voice OS"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Orb & Transcript Feed */}
        <div className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-slate-800 bg-slate-900/70">
            <button
              type="button"
              onClick={() => {
                cancelActiveSpeech();
                toggleListening();
              }}
              disabled={!isSupported}
              className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center border transition shrink-0 cursor-pointer ${
                isListening
                  ? 'bg-rose-600 border-rose-400 text-white voice-os-orb-pulse'
                  : isSupported
                  ? 'bg-cyan-600 hover:bg-cyan-500 border-cyan-400 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              <span className="text-[10px] font-bold mt-1">
                {isListening ? 'ĐANG NGHE' : 'NÓI NGAY'}
              </span>
            </button>

            <div className="flex-1 w-full space-y-2 max-h-56 overflow-y-auto pr-1">
              {logs.map((item) => (
                <div
                  key={item.id}
                  className={`px-3 py-2 rounded-lg text-xs leading-relaxed space-y-2 ${
                    item.role === 'user'
                      ? 'bg-sky-950/80 border border-sky-700/60 text-sky-100 ml-6'
                      : 'bg-slate-800 border border-slate-700 text-slate-200 mr-6'
                  }`}
                >
                  <div>
                    <span className="font-bold mr-1.5 text-[10px] uppercase text-cyan-400">
                      {item.role === 'user' ? 'Bạn:' : 'Voice OS:'}
                    </span>
                    {item.text}
                  </div>
                  {item.clarifyOptions && item.clarifyOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.clarifyOptions.map((opt) => (
                        <button
                          key={opt.command}
                          type="button"
                          onClick={() => void runCommand(opt.command, 1)}
                          className="px-2.5 py-1 rounded-md bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/50 text-[11px] font-semibold text-cyan-200 transition-colors cursor-pointer"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {interimText && (
                <div className="px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 italic">
                  “{interimText}...”
                </div>
              )}
              {processing && (
                <div className="inline-flex items-center gap-2 text-xs text-cyan-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {isEn ? 'Analyzing intent...' : 'Đang phân tích ý định & tri thức...'}
                </div>
              )}
              {speechError && (
                <div className="text-xs text-amber-300">{speechError}</div>
              )}
            </div>
          </div>

          {/* Text Command Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = inputCmd.trim();
              if (!trimmed) return;
              setInputCmd('');
              void runCommand(trimmed, 1);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={inputCmd}
              onChange={(e) => setInputCmd(e.target.value)}
              placeholder={
                isEn
                  ? 'Speak or type naturally (e.g., "open mini periodic table", "open mini forum", "wonder 2")...'
                  : 'Nói/gõ tự nhiên ("bật bảng tuần hoàn", "bật minichat diễn đàn", "vẽ toán", "tắt bảng tuần hoàn")...'
              }
              className="flex-1 px-3 py-2.5 rounded-lg border border-slate-700 bg-slate-900 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={processing || !inputCmd.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              {isEn ? 'Run' : 'Thực thi'}
            </button>
          </form>

          {/* Preset Voice Command Chips */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              {isEn ? 'Instant Voice / Command Presets' : 'Lệnh & Câu hỏi mẫu thử ngay'}
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void runCommand(chip, 1)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-cyan-500 text-xs text-slate-200 transition cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
