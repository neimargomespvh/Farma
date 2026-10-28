import { useState, useCallback } from 'react';
import { Sale, Branch } from '../types/pharmacy';

export interface PrinterConfig {
  paperWidth: '58mm' | '80mm';
  autoCut: boolean;
  printQrCode: boolean;
}

export function useThermalPrinter() {
  const [config, setConfig] = useState<PrinterConfig>({
    paperWidth: '80mm',
    autoCut: true,
    printQrCode: true
  });

  const [isPrinting, setIsPrinting] = useState(false);

  const formatEscPosText = useCallback((sale: Sale, branch: Branch): string => {
    const is80 = config.paperWidth === '80mm';
    const width = is80 ? 48 : 32;
    const divider = '-'.repeat(width);

    const center = (text: string) => {
      const pad = Math.max(0, Math.floor((width - text.length) / 2));
      return ' '.repeat(pad) + text;
    };

    const twoCol = (left: string, right: string) => {
      const space = Math.max(1, width - left.length - right.length);
      return left + ' '.repeat(space) + right;
    };

    let receipt = '';
    receipt += center(branch.name.toUpperCase()) + '\n';
    receipt += center(`CNPJ: ${branch.cnpj}`) + '\n';
    receipt += center(`${branch.city} - ${branch.state} | ${branch.phone}`) + '\n';
    receipt += divider + '\n';
    receipt += center('DOCUMENTO AUXILIAR DA NOTA FISCAL DE CONSUMIDOR ELETRONICA') + '\n';
    receipt += center(`NFC-e No ${sale.nfceNumber || '000000'} - SERIE 001`) + '\n';
    receipt += divider + '\n';
    receipt += twoCol('ITEM CODIGO DESCRICAO', 'QTD x UNIT = TOTAL') + '\n';
    receipt += divider + '\n';

    sale.items.forEach((item, index) => {
      const num = (index + 1).toString().padStart(2, '0');
      const desc = `${num} ${item.product.name}`.substring(0, width - 2);
      const itemTotal = item.total ?? (item.quantity * item.unitPrice);
      const val = `${item.quantity} un x R$ ${item.unitPrice.toFixed(2)} = R$ ${itemTotal.toFixed(2)}`;
      receipt += desc + '\n';
      receipt += twoCol(`   Lote: ${item.selectedBatch || 'PADRAO'}`, val) + '\n';
    });

    receipt += divider + '\n';
    receipt += twoCol('QTD. TOTAL DE ITENS:', sale.items.reduce((s, i) => s + i.quantity, 0).toString()) + '\n';
    receipt += twoCol('SUBTOTAL:', `R$ ${sale.subtotal.toFixed(2)}`) + '\n';
    if (sale.discountTotal > 0) {
      receipt += twoCol('DESCONTOS:', `- R$ ${sale.discountTotal.toFixed(2)}`) + '\n';
    }
    receipt += twoCol('VALOR TOTAL A PAGAR:', `R$ ${sale.total.toFixed(2)}`) + '\n';
    receipt += twoCol('FORMA DE PAGAMENTO:', sale.paymentMethod.toUpperCase()) + '\n';
    receipt += divider + '\n';
    receipt += center('CHAVE DE ACESSO SEFAZ') + '\n';
    receipt += center(sale.nfceAccessKey || 'N/A') + '\n';
    receipt += divider + '\n';
    receipt += center('Consulte pela Chave de Acesso em:') + '\n';
    receipt += center('https://www.nfce.fazenda.sp.gov.br/consulta') + '\n';
    receipt += divider + '\n';
    receipt += center(`Operador: ${sale.operatorName} | Emissao: ${sale.timestamp}`) + '\n';
    receipt += center('OBRIGADO PELA PREFERENCIA!') + '\n\n\n';

    return receipt;
  }, [config]);

  const printReceipt = useCallback(async (sale: Sale, branch: Branch) => {
    setIsPrinting(true);
    try {
      // Abre janela com folha formatada especificamente para impressora térmica (58mm / 80mm)
      const is80 = config.paperWidth === '80mm';
      const printWindow = window.open('', '_blank', 'width=450,height=600');
      if (!printWindow) {
        window.print();
        return;
      }

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Cupom Fiscal NFC-e #${sale.code}</title>
          <style>
            @page {
              margin: 0;
              size: ${is80 ? '80mm' : '58mm'} auto;
            }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: ${is80 ? '11px' : '9px'};
              width: ${is80 ? '72mm' : '48mm'};
              margin: 0 auto;
              padding: 10px 0;
              color: #000;
              line-height: 1.25;
            }
            .center { text-align: center; }
            .divider { border-top: 1px dashed #000; margin: 4px 0; }
            .row { display: flex; justify-content: space-between; }
            .bold { font-weight: bold; }
            .qrcode { text-align: center; margin: 8px 0; }
          </style>
        </head>
        <body>
          <div class="center bold">${branch.name.toUpperCase()}</div>
          <div class="center">CNPJ: ${branch.cnpj}</div>
          <div class="center">${branch.city} - ${branch.state}</div>
          <div class="divider"></div>
          <div class="center bold">NFC-e - Documento Auxiliar</div>
          <div class="center">Cupom No: ${sale.nfceNumber || sale.code}</div>
          <div class="divider"></div>
          ${sale.items.map(item => `
            <div class="bold">${item.product.name}</div>
            <div class="row">
              <span>${item.quantity}x R$ ${item.unitPrice.toFixed(2)}</span>
              <span>R$ ${(item.total ?? (item.quantity * item.unitPrice)).toFixed(2)}</span>
            </div>
          `).join('')}
          <div class="divider"></div>
          <div class="row bold">
            <span>TOTAL:</span>
            <span>R$ ${sale.total.toFixed(2)}</span>
          </div>
          <div class="row">
            <span>Pagamento:</span>
            <span>${sale.paymentMethod.toUpperCase()}</span>
          </div>
          <div class="divider"></div>
          <div class="center" style="font-size: 8px; word-break: break-all;">
            CHAVE SEFAZ:<br/>${sale.nfceAccessKey}
          </div>
          <div class="divider"></div>
          <div class="center">Operador: ${sale.operatorName}</div>
          <div class="center">${sale.timestamp}</div>
          <div class="center bold" style="margin-top: 8px;">OBRIGADO PELA PREFERENCIA</div>
        </body>
        </html>
      `);

      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    } finally {
      setIsPrinting(false);
    }
  }, [config]);

  return {
    config,
    setConfig,
    isPrinting,
    formatEscPosText,
    printReceipt
  };
}
