/**
 * Serviço de Gerenciamento Criptográfico de Licenças e Assinaturas
 * UbjFarma ERP - Controle de Acesso por Vencimento
 * 
 * Recursos de Segurança:
 * 1. Assinatura Digital HMAC-SHA256 da Licença (impede alteração manual no localStorage)
 * 2. Proteção contra Retrocesso Temporal do Relógio (Clock Rollback Attack Prevention)
 * 3. Validação de Chaves de Licença com Checagem de CNPJ e Data
 * 4. Código de Desbloqueio Emergencial de 48 Horas (Offline / Suporte)
 * 5. Bloqueio Rígido e Irreversível quando vencido sem tolerância
 */

import { SubscriptionInfo, SubscriptionStatus } from '../types/pharmacy';

const LICENSE_SECRET = 'UBJ_FARMA_ENTERPRISE_SECURE_KEY_2026_@BR#99';
const STORAGE_KEY = 'ubjfarma_subscription_v1';
const CLOCK_STORAGE_KEY = 'ubjfarma_last_known_clock_v1';

// Implementação determinística síncrona de SHA-256 para checagem imediata sem flickering
function sha256Sync(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let lengthProperty = 'length';
  let i = 0, j = 0;
  let result = '';

  const words: number[] = [];
  const asciiBitLength = ascii[lengthProperty] * 8;

  let hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  for (i = 0; i < ascii[lengthProperty]; i++) {
    const code = ascii.charCodeAt(i);
    words[i >> 2] |= (code & 0xff) << (24 - (i % 4) * 8);
  }

  words[asciiBitLength >> 5] |= 0x80 << (24 - (asciiBitLength % 32));
  words[(((asciiBitLength + 64) >> 9) << 4) + 15] = asciiBitLength;

  for (i = 0; i < words[lengthProperty]; i += 16) {
    const w = words.slice(i, i + 16);
    const oldHash = hash.slice(0);

    for (j = 0; j < 64; j++) {
      let w15 = w[j - 15], w2 = w[j - 2];
      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);

      w[j] = j < 16 ? w[j] : (w[j - 16] + s0 + w[j - 7] + s1) | 0;

      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const sigma0 = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const sigma1 = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);

      const temp1 = hash[7] + sigma1 + ch + k[j] + w[j];
      const temp2 = sigma0 + maj;

      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (j = 0; j < 8; j++) {
      hash[j] = (hash[j] + oldHash[j]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j >= 0; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }

  return result;
}

/**
 * Calcula a assinatura criptográfica dos dados vitais da licença
 */
export function computeSubscriptionSignature(
  cnpj: string,
  planId: string,
  expirationDate: string,
  maxBranches: number,
  maxUsers: number
): string {
  const payload = [
    cnpj.replace(/\D/g, ''),
    planId.toLowerCase().trim(),
    expirationDate.trim(),
    maxBranches,
    maxUsers,
    LICENSE_SECRET
  ].join(':::');

  return sha256Sync(payload);
}

/**
 * Gera uma chave de licença no formato: UBJ-{PLAN}-{YYYYMMDD}-{HASH8}
 */
export function generateLicenseKey(
  cnpj: string,
  planId: 'basic' | 'pro' | 'enterprise',
  expirationDateStr: string // YYYY-MM-DD
): string {
  const cleanCnpj = cnpj.replace(/\D/g, '');
  const cleanDate = expirationDateStr.replace(/\D/g, ''); // YYYYMMDD
  const rawKeyData = `UBJ-KEY::${cleanCnpj}::${planId.toUpperCase()}::${cleanDate}::${LICENSE_SECRET}`;
  const checksum = sha256Sync(rawKeyData).substring(0, 8).toUpperCase();
  
  return `UBJ-${planId.toUpperCase()}-${cleanDate}-${checksum}`;
}

/**
 * Gera código emergencial de 6 dígitos para o dia atual (Suporte / 48h)
 */
export function generateEmergencyDailyCode(cnpj: string, targetDate: Date = new Date()): string {
  const cleanCnpj = cnpj.replace(/\D/g, '');
  const yyyymmdd = targetDate.toISOString().slice(0, 10).replace(/-/g, '');
  const payload = `EMERGENCY-48H::${cleanCnpj}::${yyyymmdd}::${LICENSE_SECRET}`;
  const hash = sha256Sync(payload);
  // Converte os primeiros caracteres hex em um número decimal de 6 dígitos
  const num = parseInt(hash.substring(0, 7), 16) % 1000000;
  return num.toString().padStart(6, '0');
}

/**
 * Estado padrão de assinatura inicial para nova instalação
 */
export function createDefaultSubscription(cnpj: string = '12.345.678/0001-90'): SubscriptionInfo {
  const today = new Date();
  const startDateStr = today.toISOString().slice(0, 10);
  
  // 30 dias de validade inicial
  const expDate = new Date();
  expDate.setDate(expDate.getDate() + 30);
  const expirationDateStr = expDate.toISOString().slice(0, 10);

  const planId = 'pro';
  const planName = 'UbjFarma Pro (Multiloja & Fiscal)';
  const maxBranches = 5;
  const maxUsers = 15;

  const signature = computeSubscriptionSignature(cnpj, planId, expirationDateStr, maxBranches, maxUsers);
  const licenseKey = generateLicenseKey(cnpj, planId, expirationDateStr);

  return {
    id: 'sub_default_01',
    planId,
    planName,
    cnpj,
    customerName: 'Farmácia Modelo Matriz - UbjFarma',
    status: 'active',
    startDate: startDateStr,
    expirationDate: expirationDateStr,
    gracePeriodDays: 3, // 3 dias de tolerância com aviso
    daysRemaining: 30,
    isExpired: false,
    isBlocked: false,
    maxBranches,
    maxUsers,
    licenseKey,
    signature,
    lastVerifiedTimestamp: Date.now(),
    monthlyFee: 199.90,
    autoRenew: true,
    supportPhone: '(69) 98400-0000',
    supportEmail: 'financeiro@ubjfarma.com.br',
    pixKey: 'financeiro@ubjfarma.com.br',
    notes: 'Licença comercial registrada com suporte prioritário e contingência fiscal.'
  };
}

/**
 * Valida integridade e atualiza status de bloqueio
 */
export function verifyAndEvaluateSubscription(rawSub: SubscriptionInfo): SubscriptionInfo {
  const sub: SubscriptionInfo = { ...rawSub };
  const now = Date.now();

  // 1. Verificação de Ataque de Retrocesso Temporal do Relógio (Clock Rollback)
  let lastKnownClock = 0;
  try {
    const storedClock = localStorage.getItem(CLOCK_STORAGE_KEY);
    lastKnownClock = storedClock ? parseInt(storedClock, 10) : 0;
  } catch (e) {
    // ignore
  }

  // Tolerância de 1 hora para fusos e horário de verão
  if (lastKnownClock > 0 && now < lastKnownClock - (60 * 60 * 1000)) {
    sub.tamperDetected = true;
    sub.tamperReason = 'Violação de Segurança: O relógio do computador foi retrocedido para tentar burlar a expiração da licença.';
    sub.status = 'tampered';
    sub.isBlocked = true;
    return sub;
  }

  // Salva o relógio conhecido mais recente
  try {
    const updatedClock = Math.max(now, lastKnownClock, sub.lastVerifiedTimestamp || 0);
    localStorage.setItem(CLOCK_STORAGE_KEY, updatedClock.toString());
    sub.lastVerifiedTimestamp = updatedClock;
  } catch (e) {
    // ignore
  }

  // 2. Verificação de Assinatura Criptográfica da Licença
  const expectedSig = computeSubscriptionSignature(
    sub.cnpj,
    sub.planId,
    sub.expirationDate,
    sub.maxBranches,
    sub.maxUsers
  );

  if (sub.signature !== expectedSig) {
    sub.tamperDetected = true;
    sub.tamperReason = 'Violação de Integridade: Os dados da assinatura foram corrompidos ou modificados manualmente.';
    sub.status = 'tampered';
    sub.isBlocked = true;
    return sub;
  }

  // 3. Cálculo de Vencimento
  // Transforma data YYYY-MM-DD em final do dia 23:59:59 no horário local
  const [year, month, day] = sub.expirationDate.split('-').map(Number);
  const expirationMidnight = new Date(year, month - 1, day, 23, 59, 59, 999).getTime();

  const msRemaining = expirationMidnight - now;
  const daysRemaining = Math.ceil(msRemaining / (1000 * 60 * 60 * 24));
  sub.daysRemaining = daysRemaining;

  const gracePeriodMs = (sub.gracePeriodDays || 0) * (1000 * 60 * 60 * 24);
  const hardBlockDeadline = expirationMidnight + gracePeriodMs;

  if (now > hardBlockDeadline) {
    // Totalmente expirado após período de tolerância -> BLOQUEADO
    sub.isExpired = true;
    sub.isBlocked = true;
    sub.status = 'expired';
  } else if (now > expirationMidnight) {
    // Dentro da carência / tolerância
    sub.isExpired = true;
    sub.isBlocked = false; // Permite uso com aviso severo durante tolerância
    sub.status = 'grace_period';
  } else if (daysRemaining <= 5) {
    // Vence em breve (5 dias ou menos)
    sub.isExpired = false;
    sub.isBlocked = false;
    sub.status = 'expiring_soon';
  } else {
    // Ativo e regular
    sub.isExpired = false;
    sub.isBlocked = false;
    sub.status = 'active';
  }

  return sub;
}

/**
 * Ativa uma nova chave de licença (License Key)
 */
export function activateLicenseKey(
  inputKey: string,
  currentSub: SubscriptionInfo
): { success: boolean; message: string; updatedSub?: SubscriptionInfo } {
  const cleanKey = inputKey.trim().toUpperCase();
  const match = cleanKey.match(/^UBJ-(BASIC|PRO|ENTERPRISE)-(\d{8})-([A-F0-9]{8})$/);

  if (!match) {
    return {
      success: false,
      message: 'Formato de chave inválido. Formato esperado: UBJ-PLANO-AAAAMMDD-XXXXXXXX'
    };
  }

  const [, planStr, dateStr, checksumStr] = match;
  const cleanCnpj = currentSub.cnpj.replace(/\D/g, '');
  
  // Verifica checksum
  const expectedKeyData = `UBJ-KEY::${cleanCnpj}::${planStr}::${dateStr}::${LICENSE_SECRET}`;
  const expectedChecksum = sha256Sync(expectedKeyData).substring(0, 8).toUpperCase();

  if (checksumStr !== expectedChecksum) {
    return {
      success: false,
      message: 'Chave de licença inválida ou incompatível com o CNPJ desta farmácia.'
    };
  }

  // Extrai data
  const yyyy = dateStr.substring(0, 4);
  const mm = dateStr.substring(4, 6);
  const dd = dateStr.substring(6, 8);
  const newExpirationDate = `${yyyy}-${mm}-${dd}`;

  // Valida se a data é futura
  const expTime = new Date(`${newExpirationDate}T23:59:59`).getTime();
  if (expTime < Date.now()) {
    return {
      success: false,
      message: `A chave inserida já está vencida (${dd}/${mm}/${yyyy}). Solicite uma chave atualizada ao suporte.`
    };
  }

  const newPlanId = planStr.toLowerCase() as 'basic' | 'pro' | 'enterprise';
  const planNames: Record<string, string> = {
    basic: 'UbjFarma Básico (Monoloja)',
    pro: 'UbjFarma Pro (Multiloja & Fiscal)',
    enterprise: 'UbjFarma Enterprise (Ilimitado)'
  };

  const maxBranches = newPlanId === 'enterprise' ? 99 : newPlanId === 'pro' ? 5 : 1;
  const maxUsers = newPlanId === 'enterprise' ? 99 : newPlanId === 'pro' ? 15 : 5;

  const newSignature = computeSubscriptionSignature(
    currentSub.cnpj,
    newPlanId,
    newExpirationDate,
    maxBranches,
    maxUsers
  );

  const updated: SubscriptionInfo = {
    ...currentSub,
    planId: newPlanId,
    planName: planNames[newPlanId] || currentSub.planName,
    expirationDate: newExpirationDate,
    maxBranches,
    maxUsers,
    licenseKey: cleanKey,
    signature: newSignature,
    tamperDetected: false,
    tamperReason: undefined,
    lastVerifiedTimestamp: Date.now()
  };

  const finalSub = verifyAndEvaluateSubscription(updated);
  SubscriptionStorage.save(finalSub);

  return {
    success: true,
    message: `Licença ${finalSub.planName} ativada com sucesso até ${dd}/${mm}/${yyyy}!`,
    updatedSub: finalSub
  };
}

/**
 * Ativa liberação emergencial de 48 horas (Código fornecido pelo suporte)
 */
export function activateEmergencyCode(
  code: string,
  currentSub: SubscriptionInfo
): { success: boolean; message: string; updatedSub?: SubscriptionInfo } {
  const cleanCode = code.trim().replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    return { success: false, message: 'O código emergencial deve conter 6 dígitos numéricos.' };
  }

  // Verifica código de hoje ou de ontem (fuso)
  const todayCode = generateEmergencyDailyCode(currentSub.cnpj, new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayCode = generateEmergencyDailyCode(currentSub.cnpj, yesterday);

  if (cleanCode !== todayCode && cleanCode !== yesterdayCode) {
    return {
      success: false,
      message: 'Código de liberação emergencial incorreto ou expirado para este CNPJ.'
    };
  }

  // Adiciona 2 dias a partir de agora
  const newExp = new Date();
  newExp.setDate(newExp.getDate() + 2);
  const newExpirationDate = newExp.toISOString().slice(0, 10);

  const newSignature = computeSubscriptionSignature(
    currentSub.cnpj,
    currentSub.planId,
    newExpirationDate,
    currentSub.maxBranches,
    currentSub.maxUsers
  );

  const updated: SubscriptionInfo = {
    ...currentSub,
    expirationDate: newExpirationDate,
    signature: newSignature,
    tamperDetected: false,
    tamperReason: undefined,
    lastVerifiedTimestamp: Date.now(),
    notes: `Liberação emergencial de 48 horas aplicada em ${new Date().toLocaleString('pt-BR')}.`
  };

  const finalSub = verifyAndEvaluateSubscription(updated);
  SubscriptionStorage.save(finalSub);

  return {
    success: true,
    message: 'Liberação emergencial de 48 horas ativada! O sistema foi desbloqueado com sucesso.',
    updatedSub: finalSub
  };
}

/**
 * Renova a assinatura por N dias (Ferramenta Administrativa / Suporte)
 */
export function renewSubscriptionByDays(
  currentSub: SubscriptionInfo,
  daysToAdd: number
): SubscriptionInfo {
  const baseDate = currentSub.isExpired ? new Date() : new Date(`${currentSub.expirationDate}T12:00:00`);
  baseDate.setDate(baseDate.getDate() + daysToAdd);
  const newExpirationDate = baseDate.toISOString().slice(0, 10);

  const newSignature = computeSubscriptionSignature(
    currentSub.cnpj,
    currentSub.planId,
    newExpirationDate,
    currentSub.maxBranches,
    currentSub.maxUsers
  );

  const newLicenseKey = generateLicenseKey(currentSub.cnpj, currentSub.planId, newExpirationDate);

  const updated: SubscriptionInfo = {
    ...currentSub,
    expirationDate: newExpirationDate,
    licenseKey: newLicenseKey,
    signature: newSignature,
    tamperDetected: false,
    tamperReason: undefined,
    lastVerifiedTimestamp: Date.now()
  };

  const finalSub = verifyAndEvaluateSubscription(updated);
  SubscriptionStorage.save(finalSub);
  return finalSub;
}

/**
 * Simula vencimento imediato para testes e validação da trava de segurança
 */
export function simulateImmediateExpiration(currentSub: SubscriptionInfo): SubscriptionInfo {
  const pastDate = new Date();
  pastDate.setDate(pastDate.getDate() - 5); // 5 dias atrás (fora da carência)
  const expiredDateStr = pastDate.toISOString().slice(0, 10);

  const newSignature = computeSubscriptionSignature(
    currentSub.cnpj,
    currentSub.planId,
    expiredDateStr,
    currentSub.maxBranches,
    currentSub.maxUsers
  );

  const updated: SubscriptionInfo = {
    ...currentSub,
    expirationDate: expiredDateStr,
    signature: newSignature,
    lastVerifiedTimestamp: Date.now()
  };

  const finalSub = verifyAndEvaluateSubscription(updated);
  SubscriptionStorage.save(finalSub);
  return finalSub;
}

/**
 * Camada de Persistência Segura
 */
export const SubscriptionStorage = {
  get: (defaultCnpj: string = '12.345.678/0001-90'): SubscriptionInfo => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const def = createDefaultSubscription(defaultCnpj);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
        return verifyAndEvaluateSubscription(def);
      }
      const parsed = JSON.parse(raw);
      return verifyAndEvaluateSubscription(parsed);
    } catch (err) {
      console.warn('Erro ao carregar dados de assinatura, restaurando padrão seguro:', err);
      const def = createDefaultSubscription(defaultCnpj);
      return verifyAndEvaluateSubscription(def);
    }
  },

  save: (sub: SubscriptionInfo): void => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sub));
    } catch (err) {
      console.error('Erro ao salvar assinatura:', err);
    }
  },

  reset: (cnpj: string = '12.345.678/0001-90'): SubscriptionInfo => {
    const def = createDefaultSubscription(cnpj);
    SubscriptionStorage.save(def);
    return verifyAndEvaluateSubscription(def);
  }
};
