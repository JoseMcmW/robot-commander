import { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronDown, Keyboard, Mic, Send } from 'lucide-react';
import type {
  SpeechRecognition,
  SpeechRecognitionEvent,
  SpeechRecognitionErrorEvent
} from '@/types';

interface VoiceInputProps {
  onCommand: (text: string) => void;
  disabled?: boolean;
  onListeningChange?: (listening: boolean) => void;
}

export function VoiceInput({ onCommand, disabled = false, onListeningChange }: VoiceInputProps) {
  const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [panel, setPanel] = useState<'transcript' | 'keyboard' | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [supported] = useState(Boolean(SpeechRecognitionCtor));
  const lastTranscriptRef = useRef('');

  useEffect(() => {
    onListeningChange?.(isListening);
  }, [isListening, onListeningChange]);

  // Función para enviar el comando
  const sendCommand = useCallback((text: string) => {
    if (text.trim()) {
      console.log('🎤 Enviando comando:', text);
      onCommand(text.trim());
      setTranscript(text.trim());
      lastTranscriptRef.current = '';
    }
  }, [onCommand]);

  // Función para detener la escucha y enviar si hay contenido
  const stopAndSend = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch { /* ignore */ }
    }
    if (lastTranscriptRef.current.trim()) {
      sendCommand(lastTranscriptRef.current);
    }
    setIsListening(false);
  }, [sendCommand]);

  useEffect(() => {
    if (!SpeechRecognitionCtor) return;

    const recog = new SpeechRecognitionCtor();
    recog.continuous = true;
    recog.interimResults = true;
    recog.lang = 'es-ES';
    recog.maxAlternatives = 1;

    recog.onresult = (event: SpeechRecognitionEvent) => {
      let currentTranscript = '';

      for (let i = 0; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript;
      }

      console.log('🎤 Transcript:', currentTranscript);
      setTranscript(currentTranscript);
      lastTranscriptRef.current = currentTranscript;
    };

    recog.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('❌ Error de reconocimiento de voz:', event.error);
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        setIsListening(false);
      }
      if (event.error === 'not-allowed') {
        setTranscript('⚠️ Permisos de micrófono denegados. Usa el teclado.');
        setPanel('transcript');
      }
    };

    recog.onend = () => {
      console.log('🔚 Reconocimiento terminado');
      // Chrome puede cerrar el reconocimiento solo: no dejar el botón en "Escuchando"
      setIsListening(false);
    };

    recognitionRef.current = recog;

    return () => {
      try { recog.stop(); } catch { /* ignore */ }
    };
  }, [SpeechRecognitionCtor]);

  const toggleListening = () => {
    if (!supported) {
      setTranscript('⚠️ Tu navegador no soporta voz. Usa el teclado.');
      setPanel('transcript');
      return;
    }

    if (isListening) {
      // Detener y enviar lo que haya
      stopAndSend();
    } else {
      // Iniciar escucha
      setTranscript('');
      lastTranscriptRef.current = '';
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error('Error starting recognition:', e);
        // Reiniciar el reconocimiento si falla
        setTimeout(() => {
          try {
            recognitionRef.current?.start();
            setIsListening(true);
          } catch { /* ignore */ }
        }, 100);
      }
    }
  };

  // Manejar envío manual
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualInput.trim() && !disabled) {
      sendCommand(manualInput);
      setManualInput('');
    }
  };

  const toggle = (next: 'transcript' | 'keyboard') => setPanel((p) => (p === next ? null : next));
  const label = isListening
    ? transcript || 'Escuchando... toca el micrófono para enviar'
    : disabled
      ? 'Procesando...'
      : transcript || 'Toca el micrófono y habla';

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#141A23]/80 p-2 backdrop-blur">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleListening}
          disabled={disabled && !isListening}
          aria-label={isListening ? 'Enviar comando de voz' : 'Hablar'}
          className={`grid size-11 shrink-0 place-items-center rounded-xl transition-all disabled:opacity-40 ${
            isListening
              ? 'animate-pulse bg-[#F43F5E] text-white shadow-lg shadow-rose-500/40'
              : 'bg-gradient-to-br from-[#22D3EE] to-[#0891B2] text-[#04141a] shadow-lg shadow-cyan-500/20 hover:brightness-110'
          }`}
        >
          <Mic size={20} />
        </button>
        <button
          type="button"
          onClick={() => toggle('keyboard')}
          aria-label="Escribir un comando"
          aria-expanded={panel === 'keyboard'}
          className={`grid size-11 shrink-0 place-items-center rounded-xl border transition-colors ${
            panel === 'keyboard'
              ? 'border-[#22D3EE]/50 bg-[#22D3EE]/10 text-[#22D3EE]'
              : 'border-white/[0.07] bg-white/[0.03] text-slate-300 hover:text-white'
          }`}
        >
          <Keyboard size={20} />
        </button>
        <button
          type="button"
          onClick={() => toggle('transcript')}
          aria-label="Ver el comando dictado"
          aria-expanded={panel === 'transcript'}
          className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 text-left transition-colors hover:bg-white/[0.03]"
        >
          <span className="min-w-0 flex-1 truncate text-xs text-slate-400">{label}</span>
          <ChevronDown size={16} className={`shrink-0 text-slate-500 transition-transform ${panel === 'transcript' ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {panel === 'transcript' && (
        <p className="thin-scroll mt-2 max-h-24 overflow-y-auto break-words rounded-xl bg-black/30 px-3 py-2 text-xs text-slate-200">
          {transcript || 'Aquí verás lo que digas por el micrófono.'}
        </p>
      )}

      {panel === 'keyboard' && (
        <form onSubmit={handleManualSubmit} className="mt-2 flex gap-2">
          <input
            type="text"
            autoFocus
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Escribe un comando..."
            aria-label="Comando"
            className="min-w-0 flex-1 rounded-xl border border-white/[0.07] bg-black/30 px-3 py-2 text-base text-white placeholder:text-slate-500 focus:border-[#22D3EE]/60 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            aria-label="Enviar"
            disabled={!manualInput.trim() || disabled}
            className="grid w-11 shrink-0 place-items-center rounded-xl bg-[#22D3EE] text-[#04141a] transition-opacity disabled:opacity-30"
          >
            <Send size={16} />
          </button>
        </form>
      )}
    </div>
  );
}
