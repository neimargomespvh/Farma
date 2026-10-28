import { useEffect, useRef } from 'react';

interface PDVBarcodeListenerProps {
  onBarcodeScanned: (barcode: string) => void;
  enabled?: boolean;
}

/**
 * Listener global para leitores de código de barras USB/HID.
 * Pistolas de código de barras digitam sequências em alta velocidade (< 50ms por tecla)
 * terminando em 'Enter'. Este componente captura e despacha sem interferir em inputs de texto comuns.
 */
export const PDVBarcodeListener: React.FC<PDVBarcodeListenerProps> = ({
  onBarcodeScanned,
  enabled = true
}) => {
  const bufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignora se estiver digitando em campos de input text / textarea comuns
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      
      const now = Date.now();
      const diff = now - lastKeyTimeRef.current;
      lastKeyTimeRef.current = now;

      // Se for Enter e o buffer tiver pelo menos 8 dígitos numéricos (padrão EAN/barras)
      if (e.key === 'Enter') {
        const barcode = bufferRef.current.trim();
        bufferRef.current = '';

        if (barcode.length >= 6 && /^\d+$/.test(barcode)) {
          // Previne submissão acidental de form se detectado leitor físico
          if (!isInput) {
            e.preventDefault();
          }
          onBarcodeScanned(barcode);
        }
        return;
      }

      // Se o intervalo entre teclas for maior que 60ms, reinicia buffer (usuário humano digitando)
      if (diff > 80 && bufferRef.current.length > 0) {
        bufferRef.current = '';
      }

      // Adiciona caractere imprimível ao buffer
      if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        bufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onBarcodeScanned]);

  return null;
};
