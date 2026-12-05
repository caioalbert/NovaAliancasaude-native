import { Ionicons } from '@expo/vector-icons';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useState, useCallback, useEffect } from 'react';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, radius, spacing } from '@/constants/theme';
import { modules } from '@/constants/copy';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, ApiError } from '@/lib/api/client';
import { formatCurrency, formatDate } from '@/lib/format';
import type { Payment } from '@/types/cadastro';
import { PAYMENT_STATUS, BILLING_TYPE } from '@/types/cadastro';

type PaymentsResponse = {
  adesao: Payment | null;
  payments: Payment[];
  message?: string;
  demo?: boolean;
  adesao_pago_em?: string | null;
  mensalidade_valor?: number | null;
};

function isPaidStatus(status?: string) {
  return ['RECEIVED', 'CONFIRMED'].includes(status || '');
}

function getNextMonthlyDueDate(base: string) {
  const [year, month, day] = base.slice(0, 10).split('-').map(Number);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function buildProjectedInstallments(base: string) {
  const [baseYear, baseMonth, baseDay] = getNextMonthlyDueDate(base)
    .split('-')
    .map(Number);

  return Array.from({ length: 12 }, (_, index) => {
    const totalMonths = baseMonth - 1 + index;
    const year = baseYear + Math.floor(totalMonths / 12);
    const month = (totalMonths % 12) + 1;

    return {
      index: index + 1,
      dueDate: `${year}-${String(month).padStart(2, '0')}-${String(baseDay).padStart(2, '0')}`,
    };
  });
}

export default function PagamentosScreen() {
  const { token, isDependente } = useAuth();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [adesao, setAdesao] = useState<Payment | null>(null);
  const [adesaoPagoEm, setAdesaoPagoEm] = useState<string | null>(null);
  const [mensalidadeValor, setMensalidadeValor] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [simulatingId, setSimulatingId] = useState<string | null>(null);

  const fetchPayments = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError('');
    setInfoMessage('');
    try {
      const data = await apiFetch<PaymentsResponse>('/api/cliente/pagamentos', { token });
      setAdesao(data.adesao || null);
      setAdesaoPagoEm(data.adesao_pago_em || null);
      setMensalidadeValor(data.mensalidade_valor ?? null);
      setPayments(data.payments || []);
      if (data.message && (data.demo || !data.payments || data.payments.length === 0)) {
        setInfoMessage(data.message);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Erro ao carregar pagamentos. Tente novamente.');
      }
    } finally {
      setLoaded(true);
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(() => void fetchPayments(), 0);
    return () => clearTimeout(timer);
  }, [fetchPayments]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPayments();
    setRefreshing(false);
  };

  async function simulatePayment(id: string) {
    if (!token || simulatingId) return;
    setSimulatingId(id);
    setError('');
    try {
      await apiFetch('/api/cliente/pagamentos', { method: 'POST', token, body: JSON.stringify({ id }) });
      await fetchPayments();
    } catch (error) {
      setError(error instanceof ApiError ? error.message : 'Não foi possível simular o pagamento.');
    } finally {
      setSimulatingId(null);
    }
  }

  const paymentsPending = payments.filter(p => !isPaidStatus(p.status));
  const paymentsPaid    = payments.filter(p =>  isPaidStatus(p.status));
  const projectedInstallments = adesaoPagoEm ? buildProjectedInstallments(adesaoPagoEm) : [];
  const today = new Date().toISOString().slice(0, 10);

  const openPaymentLink = (url: string) => Linking.openURL(url);

  if (isDependente) {
    return (
      <View style={styles.restricted}>
        <Ionicons name="lock-closed-outline" size={48} color={colors.border} />
        <Text style={styles.restrictedTitle}>Acesso exclusivo do titular</Text>
        <Text style={styles.restrictedText}>Esta área é restrita ao titular do plano.</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.link} />
      }
    >
      <ScreenHeader
        title={modules.pagamentos.title}
        subtitle={modules.pagamentos.subtitle}
      />

      {isLoading && !loaded ? (
        <LoadingSpinner variant="inline" label="Carregando pagamentos..." />
      ) : null}

      {/* Info message (ex: aguardando confirmação de adesão) */}
      {infoMessage ? (
        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={22} color={colors.accent} />
          <Text style={styles.infoText}>{infoMessage}</Text>
        </View>
      ) : null}

      {/* Erro */}
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Estado vazio */}
      {loaded && !error && !infoMessage && payments.length === 0 && !adesao && !adesaoPagoEm && (
        <View style={styles.emptyCard}>
          <Ionicons name="receipt-outline" size={48} color={colors.border} />
          <Text style={styles.emptyTitle}>Nenhum pagamento encontrado</Text>
          <Text style={styles.emptyText}>
            Seus pagamentos aparecerão aqui após confirmação do pagamento de adesão.
          </Text>
        </View>
      )}

      {(adesao || adesaoPagoEm) && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Adesão</Text>
          {adesao ? (
            <PaymentCard
              payment={{ ...adesao, description: 'Pagamento de Adesão' }}
              onPay={!isPaidStatus(adesao.status) && adesao.invoiceUrl ? () => openPaymentLink(adesao.invoiceUrl!) : undefined}
              onBoleto={!isPaidStatus(adesao.status) && adesao.bankSlipUrl ? () => openPaymentLink(adesao.bankSlipUrl!) : undefined}
              onInvoice={isPaidStatus(adesao.status) && adesao.invoiceUrl ? () => openPaymentLink(adesao.invoiceUrl!) : undefined}
            />
          ) : (
            <View style={[styles.card, styles.cardPaid]}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <Text style={styles.cardDesc}>Pagamento de Adesão</Text>
                  <Text style={styles.cardDate}>Pago em: {formatDate(adesaoPagoEm!)}</Text>
                </View>
                <View style={[styles.badge, styles.paidBadge]}>
                  <Text style={[styles.badgeText, styles.paidBadgeText]}>✓ Pago</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Pendentes */}
      {paymentsPending.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Pendentes</Text>
          {paymentsPending.map(p => (
            <PaymentCard
              key={p.id}
              payment={p}
              onPay={p.demo ? () => void simulatePayment(p.id) : p.invoiceUrl ? () => openPaymentLink(p.invoiceUrl!) : undefined}
              paymentDisabled={Boolean(simulatingId)}
              onBoleto={p.bankSlipUrl ? () => openPaymentLink(p.bankSlipUrl!) : undefined}
            />
          ))}
        </View>
      )}

      {/* Pagos */}
      {paymentsPaid.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Pagos</Text>
          {paymentsPaid.map(p => (
            <PaymentCard
              key={p.id}
              payment={p}
              onInvoice={p.invoiceUrl ? () => openPaymentLink(p.invoiceUrl!) : undefined}
            />
          ))}
        </View>
      )}

      {payments.length === 0 && projectedInstallments.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Mensalidades</Text>
          {projectedInstallments.map(({ index, dueDate }) => {
            const overdue = dueDate < today;
            const projectedValue = mensalidadeValor ?? adesao?.value;

            return (
              <View
                key={index}
                style={[
                  styles.card,
                  { borderLeftColor: overdue ? colors.danger : colors.border },
                ]}
              >
                <View style={styles.cardFooter}>
                  <View style={styles.cardHeaderLeft}>
                    <Text style={styles.cardDesc}>Mensalidade {index}/12</Text>
                    <Text style={styles.cardDate}>Vencimento: {formatDate(dueDate)}</Text>
                  </View>
                  <View style={styles.projectedRight}>
                    <Text style={styles.projectedValue}>
                      {projectedValue != null ? formatCurrency(projectedValue) : '—'}
                    </Text>
                    <View style={[styles.badge, overdue ? styles.overdueBadge : styles.scheduledBadge]}>
                      <Text style={[styles.badgeText, overdue ? styles.overdueBadgeText : styles.scheduledBadgeText]}>
                        {overdue ? 'Não gerado' : 'Agendado'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

/* ─── PaymentCard ──────────────────────────────────────────────── */
type CardProps = {
  payment: Payment;
  onPay?: () => void;
  paymentDisabled?: boolean;
  onBoleto?: () => void;
  onInvoice?: () => void;
};

function PaymentCard({ payment, onPay, paymentDisabled, onBoleto, onInvoice }: CardProps) {
  const statusInfo = PAYMENT_STATUS[payment.status || ''] ?? {
    label: payment.status || '—',
    color: colors.textMuted,
    bg:    colors.border,
  };
  const isPaid = isPaidStatus(payment.status);

  return (
    <View style={[styles.card, isPaid ? styles.cardPaid : styles.cardPending]}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <Text style={styles.cardDesc}>{payment.description || 'Mensalidade'}</Text>
          <Text style={styles.cardDate}>
            {isPaid ? 'Pago em: ' : 'Vencimento: '}
            {formatDate(isPaid ? payment.paymentDate || payment.clientPaymentDate || payment.dueDate : payment.dueDate)}
          </Text>
          {payment.billingType && (
            <Text style={styles.cardBilling}>
              {BILLING_TYPE[payment.billingType] || payment.billingType}
            </Text>
          )}
        </View>
        <View style={[styles.badge, { backgroundColor: statusInfo.bg }]}>
          <Text style={[styles.badgeText, { color: statusInfo.color }]}>
            {isPaid ? '✓ ' : ''}{statusInfo.label}
          </Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.cardFooter}>
        <Text style={[styles.cardValue, { color: isPaid ? colors.text : colors.link }]}>
          {payment.value != null ? formatCurrency(payment.value) : '—'}
        </Text>
        <View style={styles.cardActions}>
          {onPay && (
            <Pressable
              style={({ pressed }) => [styles.btnPay, pressed && styles.pressed]}
              onPress={onPay}
              accessibilityRole="button"
              disabled={paymentDisabled}
            >
              <Text style={styles.btnPayText}>{payment.demo ? 'Simular pagamento' : 'Pagar'}</Text>
            </Pressable>
          )}
          {onBoleto && (
            <Pressable
              style={({ pressed }) => [styles.btnSecondary, pressed && styles.pressed]}
              onPress={onBoleto}
            >
              <Text style={styles.btnSecondaryText}>Ver Boleto</Text>
            </Pressable>
          )}
          {onInvoice && (
            <Pressable
              style={({ pressed }) => [styles.btnSecondary, pressed && styles.pressed]}
              onPress={onInvoice}
            >
              <Text style={styles.btnSecondaryText}>Ver Fatura</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

/* ─── Styles ───────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  restricted: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  restrictedTitle: {
    marginTop: spacing.md,
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  restrictedText: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  screen:  { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl },

  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.infoBg,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  infoText: { flex: 1, fontSize: 14, color: colors.cyan, lineHeight: 20 },

  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#804657',
    marginBottom: spacing.md,
  },
  errorText: { color: colors.danger, fontSize: 14 },

  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text },
  emptyText:  { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },

  section:      { marginBottom: spacing.lg },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },

  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
  },
  cardPending: { borderLeftColor: colors.warning },
  cardPaid:    { borderLeftColor: colors.success },

  cardHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  cardHeaderLeft: { flex: 1, marginRight: spacing.sm },
  cardDesc:       { fontSize: 15, fontWeight: '600', color: colors.text },
  cardDate:       { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  cardBilling:    { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  badge:     { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full },
  badgeText: { fontSize: 12, fontWeight: '600' },
  paidBadge: { backgroundColor: colors.successBg },
  paidBadgeText: { color: colors.success },
  overdueBadge: { backgroundColor: colors.dangerBg },
  overdueBadgeText: { color: colors.danger },
  scheduledBadge: { backgroundColor: colors.neutralBg },
  scheduledBadgeText: { color: colors.textMuted },

  cardFooter:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardValue:   { fontSize: 20, fontWeight: '700' },
  cardActions: { flexDirection: 'row', gap: spacing.sm },
  projectedRight: { alignItems: 'flex-end', gap: spacing.xs },
  projectedValue: { fontSize: 18, fontWeight: '700', color: colors.text },

  btnPay: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  btnPayText: { color: colors.surface, fontSize: 14, fontWeight: '600' },

  btnSecondary: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  btnSecondaryText: { fontSize: 14, color: colors.text, fontWeight: '500' },

  pressed: { opacity: 0.8 },
});
