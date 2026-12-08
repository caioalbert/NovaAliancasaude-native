import { useCallback, useEffect, useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { openRapidocConsultation } from '@/lib/rapidoc-browser';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useRapidocPortal } from '@/hooks/useRapidocPortal';
import { ApiError } from '@/lib/api/client';
import {
  bookConsultation, cancelConsultation, getConsultations, getConsultationSlots,
  type ConsultationRecord, type ConsultationSlot,
} from '@/lib/api/rapidoc';

const tabs = [
  { key: 'referrals', label: 'Encaminhamentos' },
  { key: 'appointments', label: 'Agendamentos' },
] as const;

function datesForSearch() {
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const end = new Date(`${day}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + 14);
  return { start: day, end: end.toISOString().slice(0, 10) };
}

function Button({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export default function ConsultasScreen() {
  const router = useRouter();
  const { tab: requestedTab } = useLocalSearchParams<{ tab?: string }>();
  const { token, cadastro } = useAuth();
  const { openingFor, openPortal } = useRapidocPortal(token);
  const [tab, setTab] = useState<'referrals' | 'appointments' | 'schedule'>(requestedTab === 'appointments' ? 'appointments' : 'referrals');
  const [overview, setOverview] = useState<Awaited<ReturnType<typeof getConsultations>>>();
  const [referral, setReferral] = useState<ConsultationRecord>();
  const [specialtyId, setSpecialtyId] = useState('');
  const [dates, setDates] = useState(datesForSearch);
  const [slots, setSlots] = useState<ConsultationSlot[] | null>(null);
  const [slotId, setSlotId] = useState('');
  const [refreshing, setRefreshing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [usePortal, setUsePortal] = useState(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!token || cadastro?.demo) return;
    setRefreshing(true);
    setError('');
    try {
      const next = await getConsultations(token, signal);
      if (signal?.aborted) return;
      setOverview(next);
      setUsePortal(false);
    } catch (cause) {
      if (signal?.aborted) return;
      if (cause instanceof ApiError && cause.status === 404) {
        setOverview(undefined);
        setUsePortal(true);
      } else {
        setUsePortal(false);
        setError(cause instanceof Error ? cause.message : 'Não foi possível carregar suas consultas.');
      }
    } finally {
      if (!signal?.aborted) setRefreshing(false);
    }
  }, [token, cadastro?.demo]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void load(controller.signal), 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [load]);

  function selectReferral(item: ConsultationRecord) {
    setReferral(item);
    setSpecialtyId(item.specialtyId);
    setSlots(null);
    setSlotId('');
    setError('');
    setNotice('');
    setTab('schedule');
  }

  async function search() {
    if (!token || busy) return;
    if (!specialtyId || !/^\d{4}-\d{2}-\d{2}$/.test(dates.start) || !/^\d{4}-\d{2}-\d{2}$/.test(dates.end) || dates.start > dates.end) {
      setError('Selecione a especialidade e informe um período válido no formato AAAA-MM-DD.');
      return;
    }
    setBusy(true);
    setError('');
    setSlots(null);
    setSlotId('');
    try {
      setSlots(await getConsultationSlots(token, specialtyId, dates.start, dates.end));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível buscar horários.');
    } finally {
      setBusy(false);
    }
  }

  async function changeAppointment(action: 'book' | 'cancel', appointmentId?: string) {
    if (!token || !overview?.schedulingEnabled || busy || refreshing) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (action === 'book' && slotId && referral?.id) {
        await bookConsultation(token, { availabilityUuid: slotId, specialtyUuid: specialtyId, referralUuid: referral.id });
        setSlotId('');
        setTab('appointments');
        setNotice('Agendamento confirmado.');
      } else if (action === 'cancel' && appointmentId) {
        await cancelConsultation(token, appointmentId);
        setNotice('Agendamento cancelado.');
      }
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a operação.');
    } finally {
      setBusy(false);
    }
  }

  const openLink = (url: string) => {
    if (overview?.demo) {
      router.push('/telemedicina');
      return;
    }
    void Linking.openURL(url).catch(() => setError('Não foi possível abrir o link.'));
  };

  if (cadastro?.demo) return <Redirect href="/telemedicina" />;

  return (
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} />} keyboardShouldPersistTaps="handled">
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {notice ? <Text accessibilityLiveRegion="polite" style={styles.details}>{notice}</Text> : null}
      {!overview && refreshing ? <LoadingSpinner variant="inline" label="Carregando consultas..." /> : null}
      {!overview && !refreshing && error ? <Button title="Tentar novamente" onPress={() => void load()} /> : null}
      {usePortal && !refreshing && (
        <View style={styles.card}>
          <Text style={styles.title}>Consultas na Rapidoc</Text>
          <Text style={styles.details}>Abra a Rapidoc para consultar horários e acompanhar suas consultas.</Text>
          <Button title={openingFor ? 'Abrindo a Rapidoc…' : 'Abrir Rapidoc'} disabled={openingFor !== null} onPress={() => void openPortal('appointments')} />
        </View>
      )}
      {overview && (
        <>
          {!overview.schedulingEnabled && <Text style={styles.details}>A confirmação e o cancelamento estão indisponíveis no momento.</Text>}
          <View style={styles.row}>
            {tabs.map(item => (
              <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: tab === item.key }} onPress={() => setTab(item.key)} style={[styles.choice, tab === item.key && styles.selected]}>
                <Text style={styles.title}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          {tab === 'referrals' && (
            overview.referrals.length ? overview.referrals.map((item, index) => (
              <View key={item.id || index} style={styles.card}>
                <Text style={styles.title}>{item.title}</Text>
                {item.details ? <Text style={styles.details}>{item.details}</Text> : null}
                {item.url && <Button title="Abrir encaminhamento" onPress={() => openLink(item.url!)} />}
                {item.id && item.available ? <Button title="Consultar horários" disabled={busy || refreshing} onPress={() => selectReferral(item)} /> : null}
              </View>
            )) : <Text style={styles.details}>Nenhum encaminhamento disponível.</Text>
          )}

          {tab === 'appointments' && (
            overview.appointments.length ? overview.appointments.map((item, index) => (
              <View key={item.id || index} style={styles.card}>
                <Text style={styles.title}>{item.title}</Text>
                {item.details ? <Text style={styles.details}>{item.details}</Text> : null}
                {item.url && <Button title="Entrar na consulta" onPress={() => { if (!overview?.demo && item.url) void openRapidocConsultation(item.url).catch(() => setError('Não foi possível abrir a consulta.')); }} />}
                {item.id && item.available && overview.schedulingEnabled ? (
                  <Button title="Cancelar agendamento" disabled={busy || refreshing} onPress={() => Alert.alert('Cancelar agendamento?', item.title, [
                    { text: 'Voltar', style: 'cancel' },
                    { text: 'Cancelar agendamento', style: 'destructive', onPress: () => void changeAppointment('cancel', item.id) },
                  ])} />
                ) : null}
              </View>
            )) : <Text style={styles.details}>Você ainda não tem consultas agendadas.</Text>
          )}

          {tab === 'schedule' && referral && (
            <View style={styles.card}>
              <Text style={styles.title}>{referral.title}</Text>
              <Text style={styles.details}>Especialidade</Text>
              {referral.specialtyId ? (
                <Text style={styles.title}>{overview.specialties.find(item => item.id === specialtyId)?.name || referral.title}</Text>
              ) : overview.specialties.map(item => (
                <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: specialtyId === item.id }} disabled={busy} onPress={() => { setSpecialtyId(item.id); setSlots(null); setSlotId(''); }} style={[styles.choice, specialtyId === item.id && styles.selected]}>
                  <Text style={styles.title}>{item.name}</Text>
                </Pressable>
              ))}
              {(['start', 'end'] as const).map((key) => {
                const label = key === 'start' ? 'Data inicial' : 'Data final';
                return (
                  <View key={key} style={styles.field}>
                    <Text style={styles.details}>{label}</Text>
                    <TextInput accessibilityLabel={label} value={dates[key]} editable={!busy} onChangeText={value => {
                      const formatted = value.replace(/\D/g, '').slice(0, 8).replace(/^(\d{4})(\d)/, '$1-$2').replace(/^(\d{4}-\d{2})(\d)/, '$1-$2');
                      setDates(previous => ({ ...previous, [key]: formatted }));
                      setSlots(null);
                      setSlotId('');
                    }} maxLength={10} keyboardType="number-pad" placeholder="AAAA-MM-DD" style={styles.input} />
                  </View>
                );
              })}
              <Button title="Buscar horários" disabled={!specialtyId || busy || refreshing} onPress={() => void search()} />
              {busy && <LoadingSpinner variant="inline" label="Aguarde..." />}
              {slots?.length === 0 ? <Text style={styles.details}>Nenhum horário disponível nesse período.</Text> : null}
              {slots?.map(slot => (
                <Pressable key={slot.id} accessibilityRole="radio" accessibilityState={{ checked: slotId === slot.id }} disabled={busy} onPress={() => setSlotId(slot.id)} style={[styles.choice, slotId === slot.id && styles.selected]}>
                  <Text style={styles.title}>{slot.label}</Text>
                </Pressable>
              ))}
              {slotId && overview.schedulingEnabled ? <Button title="Confirmar agendamento" disabled={busy || refreshing} onPress={() => void changeAppointment('book')} /> : null}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { backgroundColor: colors.card, padding: spacing.md, borderRadius: radius.lg, borderColor: colors.border, borderWidth: 1, gap: spacing.sm },
  choice: { backgroundColor: colors.card, padding: spacing.sm, borderRadius: radius.md, borderColor: colors.border, borderWidth: 1 },
  selected: { borderColor: colors.link, backgroundColor: colors.cyanBg },
  button: { minHeight: 44, justifyContent: 'center', padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.primary },
  buttonText: { color: colors.surface, textAlign: 'center', fontWeight: '600' },
  disabled: { opacity: 0.5 },
  title: { color: colors.text, fontWeight: '600' },
  details: { color: colors.textMuted },
  error: { color: colors.danger },
  field: { gap: spacing.xs },
  input: { minHeight: 44, color: colors.text, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.sm },
});
