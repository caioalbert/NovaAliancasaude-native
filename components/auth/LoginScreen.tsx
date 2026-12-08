import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type Ref } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NovaAliancaLogo } from '@/components/NovaAliancaLogo';
import { appTagline } from '@/constants/copy';
import { PRIVACY_POLICY_URL } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api/client';
import { cpfDigits, formatCpf } from '@/lib/format';
import { authErrorMessage, firstAccessError, INVALID_LOGIN_MESSAGE, isValidCpf, type AuthStage } from '@/lib/auth/login-rules';
import { CUSTOMER_PASSWORD_HINT, passwordPolicy } from '@/lib/auth/password-policy';

type LoginFieldProps = TextInputProps & {
  label: string;
  icon: 'card-outline' | 'lock-closed-outline';
  inputRef?: Ref<import('react').ComponentRef<typeof TextInput>>;
  visible?: boolean;
  onToggleVisibility?: () => void;
};

function LoginField({ label, icon, inputRef, visible, onToggleVisibility, ...inputProps }: LoginFieldProps) {
  const [focused, setFocused] = useState(false);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = height - insets.top - insets.bottom < 740;
  const tight = height - insets.top - insets.bottom < 620;
  return (
    <View style={[styles.field, compact && styles.fieldCompact, tight && styles.fieldTight]}>
      <Text style={[styles.label, compact && styles.labelCompact]}>{label}</Text>
      <View style={[styles.inputRow, compact && styles.inputRowCompact, tight && styles.inputRowTight, focused && styles.inputFocused]}>
        <Ionicons name={icon} size={23} color={colors.midnightMuted} accessible={false} />
        <TextInput
          {...inputProps}
          ref={inputRef}
          accessibilityLabel={label}
          style={[styles.input, compact && styles.inputCompact, tight && styles.inputTight]}
          placeholderTextColor={colors.midnightMuted}
          selectionColor="#9DDCC8"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {onToggleVisibility && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLocaleLowerCase('pt-BR')}`}
            accessibilityState={{ disabled: inputProps.editable === false }}
            onPress={onToggleVisibility}
            disabled={inputProps.editable === false}
            style={({ pressed }) => [styles.visibilityButton, pressed && styles.pressed]}
          >
            <Ionicons name={visible ? 'eye-outline' : 'eye-off-outline'} size={23} color={colors.midnightMuted} accessible={false} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function LoginScreen({ firstAccess = false, recovery = false }: { firstAccess?: boolean; recovery?: boolean } = {}) {
  const router = useRouter();
  const [eligible, setEligible] = useState(false);
  const { login, requestPasswordRecovery, verifyPasswordRecovery, checkFirstAccess, cancelPasswordSetup, biometricLabel, biometricEnabled, unlockWithBiometrics, pendingPasswordSetup, setPersonalPassword } = useAuth();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const availableHeight = height - insets.top - insets.bottom;
  const compact = availableHeight < 740;
  const tight = availableHeight < 620;
  const logoSize = Math.min(
    width - (tight ? 40 : 56),
    (pendingPasswordSetup || firstAccess || recovery) ? 160 : tight ? Math.max(140, (availableHeight - 438) / 0.56) : compact ? 272 : 320,
  );
  const passwordRef = useRef<import('react').ComponentRef<typeof TextInput>>(null);
  const confirmationRef = useRef<import('react').ComponentRef<typeof TextInput>>(null);
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [newPasswordVisible, setNewPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [recoveryContact, setRecoveryContact] = useState<{ hint?: string } | null>(null);
  const codeStep = recovery && recoveryContact !== null;
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const requestId = useRef(0);
  const submitting = useRef(false);

  useFocusEffect(useCallback(() => () => {
    // Back/deep-link navigation must not transfer a restricted setup session to another screen.
    requestId.current++;
    submitting.current = false;
    cancelPasswordSetup();
    setCpf(''); setEligible(false); setPassword(''); setNewPassword(''); setConfirmation('');
    setPasswordVisible(false); setNewPasswordVisible(false); setConfirmationVisible(false);
    setError(''); setRecoveryContact(null); setIsLoading(false);
  }, [cancelPasswordSetup]));

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [retryAt]);

  const submit = async (resend = false) => {
    const requestPassword = recovery && (!codeStep || resend);
    if (isLoading || submitting.current || (requestPassword && remaining > 0)) return;
    setError('');
    setPasswordVisible(false);
    setNewPasswordVisible(false);
    setConfirmationVisible(false);
    const cleanCpf = cpfDigits(cpf);
    if (!isValidCpf(cleanCpf)) { setError(recovery ? 'Informe um CPF válido com 11 dígitos.' : INVALID_LOGIN_MESSAGE); return; }
    if (pendingPasswordSetup) {
      if (newPassword.normalize('NFC') !== confirmation.normalize('NFC')) { setError('As senhas não coincidem.'); return; }
      const policyError = passwordPolicy(newPassword, cleanCpf);
      if (policyError) { setError(policyError); return; }
    } else if (codeStep && !resend && !/^\d{6}$/.test(password)) {
      setError('Informe o código de 6 dígitos.');
      return;
    } else if (!recovery && (!firstAccess || eligible)
      && (!password || (firstAccess && !/^\d{4}$/.test(password)))) {
      setError(INVALID_LOGIN_MESSAGE); return;
    }
    const stage: AuthStage = pendingPasswordSetup ? 'password-setup' : recovery ? 'recovery' : firstAccess ? 'first-access' : 'login';
    const currentRequest = ++requestId.current;
    submitting.current = true;
    setIsLoading(true);
    try {
      if (pendingPasswordSetup) {
        await setPersonalPassword(newPassword, confirmation);
        if (currentRequest !== requestId.current) return;
        setNewPassword(''); setConfirmation('');
      } else if (requestPassword) {
        const result = await requestPasswordRecovery(cleanCpf);
        if (currentRequest !== requestId.current) return;
        setPassword('');
        setRecoveryContact({ hint: result.emailHint });
        setRetryAt(Date.now() + (result.retryAfter ?? 60) * 1000);
      } else if (codeStep) {
        await verifyPasswordRecovery(cleanCpf, password);
        if (currentRequest !== requestId.current) return;
        setPassword('');
      } else {
        if (firstAccess && !eligible) {
          const result = await checkFirstAccess(cleanCpf);
          if (currentRequest !== requestId.current) return;
          setEligible(result.eligible);
          setError(firstAccessError(result) || '');
        } else await login({ cpf: cleanCpf, password, firstAccess });
        if (currentRequest !== requestId.current) return;
        setPassword('');
      }
    } catch (err) {
      if (currentRequest !== requestId.current) return;
      if (stage === 'password-setup' && err instanceof ApiError && [401, 403].includes(err.status)) {
        setEligible(false); setNewPassword(''); setConfirmation(''); setRecoveryContact(null);
      }
      setError(authErrorMessage(err instanceof ApiError ? err : null, stage));
    } finally {
      if (currentRequest === requestId.current) { submitting.current = false; setIsLoading(false); }
    }
  };

  const unlockBiometrics = async () => {
    if (isLoading || submitting.current) return;
    const currentRequest = ++requestId.current;
    submitting.current = true;
    setIsLoading(true); setError('');
    try {
      await unlockWithBiometrics();
    } catch {
      if (currentRequest === requestId.current) setError('Não foi possível desbloquear. Tente novamente ou entre com CPF e senha.');
    } finally {
      if (currentRequest === requestId.current) { submitting.current = false; setIsLoading(false); }
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, tight && styles.contentTight, { paddingTop: insets.top + (tight ? 8 : compact ? 12 : 20), paddingBottom: insets.bottom + (tight ? 12 : compact ? 16 : 20) }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.body}>
          <View style={[styles.brand, { marginBottom: tight ? 14 : compact ? 18 : 24 }]}>
            <View style={[styles.logoFrame, { height: logoSize * 0.56 }]}>
              <NovaAliancaLogo width={logoSize} style={{ marginTop: -logoSize * 0.22 }} />
            </View>
            <Text style={[styles.tagline, compact && styles.taglineCompact]}>{appTagline}</Text>
          </View>

          <View style={styles.form}>
            {pendingPasswordSetup ? (
              <>
                <Text accessibilityRole="header" style={styles.setupTitle}>Crie sua senha pessoal</Text>
                <Text style={styles.setupHint}>{CUSTOMER_PASSWORD_HINT}</Text>
                <LoginField
                  label="Nova senha" icon="lock-closed-outline" secureTextEntry={!newPasswordVisible}
                  visible={newPasswordVisible} onToggleVisibility={() => setNewPasswordVisible(v => !v)}
                  autoFocus value={newPassword} onChangeText={value => { setNewPassword(value); setError(''); }} placeholder="Crie sua nova senha"
                  autoComplete="new-password" textContentType="newPassword" autoCapitalize="none" autoCorrect={false}
                  maxLength={512} editable={!isLoading} returnKeyType="next" onSubmitEditing={() => confirmationRef.current?.focus()}
                />
                <LoginField
                  inputRef={confirmationRef} label="Repita a nova senha" icon="lock-closed-outline"
                  secureTextEntry={!confirmationVisible} visible={confirmationVisible} onToggleVisibility={() => setConfirmationVisible(v => !v)}
                  value={confirmation} onChangeText={value => { setConfirmation(value); setError(''); }} placeholder="Digite a nova senha novamente"
                  autoComplete="new-password" textContentType="newPassword" autoCapitalize="none" autoCorrect={false}
                  maxLength={512} editable={!isLoading} returnKeyType="done" onSubmitEditing={() => void submit()}
                />
              </>
            ) : codeStep ? (
              <>
                <Text accessibilityRole="header" style={styles.setupTitle}>Digite o código</Text>
                <Text style={styles.setupHint}>
                  {recoveryContact?.hint ? `Digite o código de 6 dígitos enviado ao e-mail que começa com ${recoveryContact.hint}.` : 'Digite o código de 6 dígitos enviado ao e-mail cadastrado.'}
                </Text>
                <LoginField
                  key="recovery-code" label="Código de recuperação" icon="lock-closed-outline"
                  value={password} onChangeText={value => { setPassword(value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                  autoFocus placeholder="000000" keyboardType="number-pad" maxLength={6} editable={!isLoading}
                  autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
                  textContentType="oneTimeCode" returnKeyType="done" onSubmitEditing={() => void submit()}
                />
              </>
            ) : (
              <>
                {recovery && <>
                  <Text accessibilityRole="header" style={styles.setupTitle}>Recuperar acesso</Text>
                  <Text style={styles.setupHint}>Informe o CPF para receber o código de recuperação.</Text>
                </>}
                {firstAccess && <>
                  <Text accessibilityRole="header" style={styles.setupTitle}>Primeiro acesso</Text>
                  <Text style={styles.setupHint}>Informe seu CPF para validar seu cadastro. Depois, use os 4 primeiros dígitos do CPF como senha inicial.</Text>
                </>}
                <LoginField
                  label="CPF" icon="card-outline" value={cpf} onChangeText={t => { setCpf(formatCpf(t)); setEligible(false); setPassword(''); setError(''); }}
                  autoFocus={firstAccess || recovery} placeholder="000.000.000-00" keyboardType="number-pad" maxLength={14} editable={!isLoading}
                  autoComplete="username" textContentType="username" returnKeyType={recovery || (firstAccess && !eligible) ? 'done' : 'next'}
                  onSubmitEditing={() => recovery || (firstAccess && !eligible) ? void submit() : passwordRef.current?.focus()}
                />
                {firstAccess && eligible && <Text accessibilityLiveRegion="polite" style={styles.message}>CPF validado. Informe a senha inicial para criar sua senha pessoal.</Text>}
                {!recovery && (!firstAccess || eligible) && <LoginField
                  autoFocus={firstAccess} inputRef={passwordRef} label={firstAccess ? "4 primeiros dígitos do CPF" : "Senha"} icon="lock-closed-outline" secureTextEntry={!passwordVisible}
                  visible={passwordVisible} onToggleVisibility={() => setPasswordVisible(v => !v)}
                  value={password} onChangeText={value => { setPassword(firstAccess ? value.replace(/\D/g, '').slice(0, 4) : value); setError(''); }}
                  placeholder={firstAccess ? 'Digite os 4 primeiros dígitos' : 'Digite sua senha'}
                  keyboardType={firstAccess ? 'number-pad' : 'default'} autoComplete={firstAccess ? 'off' : 'current-password'}
                  textContentType="password" autoCapitalize="none" autoCorrect={false} maxLength={firstAccess ? 4 : 512} editable={!isLoading}
                  returnKeyType="done" onSubmitEditing={() => void submit()}
                />}
              </>
            )}
            {error ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
            <Pressable
              accessibilityRole="button" accessibilityState={{ disabled: isLoading, busy: isLoading }}
              style={({ pressed }) => [styles.button, compact && styles.buttonCompact, tight && styles.buttonTight, pressed && styles.buttonPressed, isLoading && styles.disabled]}
              onPress={() => void submit()} disabled={isLoading}
            >
              {isLoading ? <ActivityIndicator color={colors.surface} accessibilityLabel="Aguarde" /> : <Text style={styles.buttonText}>{pendingPasswordSetup ? 'Salvar senha e continuar' : recovery ? (codeStep ? 'Verificar código' : 'Enviar código') : firstAccess && !eligible ? 'Validar CPF' : firstAccess ? 'Validar senha inicial' : 'Entrar'}</Text>}
            </Pressable>
            {!pendingPasswordSetup ? (
              <View style={[styles.helpLinks, compact && styles.helpLinksCompact]}>
                {recovery ? codeStep && <>
                  <Pressable accessibilityRole="button" onPress={() => void submit(true)} disabled={isLoading || remaining > 0} style={styles.helpLink}>
                    <Text style={styles.helpLinkText}>{remaining ? `Reenviar código em ${remaining}s` : 'Reenviar código'}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={isLoading} style={styles.helpLink} onPress={() => {
                    setCpf('');
                    setRecoveryContact(null);
                    setPassword('');
                    setError('');
                    setRetryAt(0);
                    setRemaining(0);
                  }}><Text style={styles.helpLinkText}>Trocar CPF</Text></Pressable>
                </> : !firstAccess && <Pressable accessibilityRole="button" onPress={() => router.push('/recuperar-acesso')} disabled={isLoading} style={styles.helpLink}><Text style={styles.helpLinkText}>Esqueceu a senha?</Text></Pressable>}
                <Pressable accessibilityRole="button" disabled={isLoading}
                  onPress={() => firstAccess || recovery ? router.replace('/login') : router.push('/primeiro-acesso' as Href)}
                  style={styles.helpLink}>
                  <Text style={styles.helpLinkText}>{firstAccess || recovery ? 'Voltar para entrar' : 'Primeiro acesso'}</Text>
                </Pressable>
                {!firstAccess && !recovery && biometricEnabled && biometricLabel && <Pressable accessibilityRole="button" style={styles.helpLink} disabled={isLoading} onPress={() => void unlockBiometrics()}><Text style={styles.helpLinkText}>Entrar com {biometricLabel}</Text></Pressable>}
              </View>
            ) : <>
              <Text style={styles.message}>Se esta etapa expirar, reinicie o primeiro acesso ou a recuperação de senha.</Text>
              <Pressable accessibilityRole="button" disabled={isLoading} style={styles.helpLink} onPress={() => {
                cancelPasswordSetup(); setEligible(false); setPassword(''); setNewPassword(''); setConfirmation(''); setError(''); setRecoveryContact(null);
                setNewPasswordVisible(false); setConfirmationVisible(false);
              }}><Text style={styles.helpLinkText}>Recomeçar</Text></Pressable>
            </>}
          </View>

          <View style={[styles.legalLinks, compact && styles.legalLinksCompact, tight && styles.legalLinksTight]}>
            <Pressable accessibilityRole="link" style={({ pressed }) => [styles.legalLink, pressed && styles.pressed]} onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
              <Text style={styles.legalLinkText}>Política de Privacidade</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.midnight },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28 },
  contentTight: { paddingHorizontal: 20 },
  body: { width: '100%', maxWidth: 400, alignSelf: 'center' },
  brand: { alignItems: 'center', marginBottom: 24 },
  // Recorta apenas o espaço transparente do PNG, preservando o desenho original.
  logoFrame: { width: '100%', alignItems: 'center', overflow: 'hidden' },
  tagline: { color: colors.surface, fontSize: 17, lineHeight: 25, textAlign: 'center', marginTop: 4 },
  taglineCompact: { fontSize: 16, lineHeight: 22 },
  form: { width: '100%' },
  field: { marginBottom: 16 },
  fieldCompact: { marginBottom: 12 },
  fieldTight: { marginBottom: 8 },
  label: { color: colors.surface, fontSize: 16, lineHeight: 22, marginBottom: 6 },
  labelCompact: { fontSize: 15, lineHeight: 20, marginBottom: 4 },
  inputRowCompact: { minHeight: 52 },
  inputRowTight: { minHeight: 48 },
  inputRow: { minHeight: 56, borderWidth: 1, borderColor: '#A8B8CC', borderRadius: radius.lg, flexDirection: 'row', alignItems: 'center', paddingLeft: 15, paddingRight: 4 },
  inputFocused: { borderColor: colors.surface, backgroundColor: '#FFFFFF08' },
  input: { flex: 1, minWidth: 0, color: colors.surface, fontSize: 18, paddingLeft: 13, paddingRight: 8, paddingVertical: 14 },
  inputCompact: { fontSize: 17, paddingVertical: 12 },
  inputTight: { paddingVertical: 10 },
  visibilityButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  setupTitle: { color: colors.surface, fontSize: 24, lineHeight: 31, fontWeight: '600', marginBottom: spacing.sm },
  setupHint: { color: colors.midnightMuted, fontSize: 15, lineHeight: 22, marginBottom: spacing.lg },
  message: { color: colors.midnightMuted, fontSize: 14, lineHeight: 21, marginBottom: spacing.md },
  errorBox: { backgroundColor: '#3B2234', borderWidth: 1, borderColor: '#BE7D8F', borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  errorText: { color: '#FFE1E7', fontSize: 14, lineHeight: 21 },
  button: { backgroundColor: colors.primary, borderRadius: radius.full, minHeight: 56, paddingHorizontal: 20, paddingVertical: 15, justifyContent: 'center', alignItems: 'center', marginTop: 4, shadowColor: '#000000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 4 },
  buttonCompact: { minHeight: 52, paddingVertical: 13 },
  buttonTight: { minHeight: 48, paddingVertical: 11 },
  buttonPressed: { backgroundColor: colors.primaryDark },
  buttonText: { color: colors.surface, fontSize: 18, lineHeight: 26, fontWeight: '700', textAlign: 'center' },
  helpLinks: { alignItems: 'center', marginTop: 12 },
  helpLinksCompact: { marginTop: 8 },
  helpLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: 8 },
  helpLinkText: { color: colors.surface, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  cooldown: { color: colors.midnightMuted, fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: spacing.sm },
  legalLinks: { marginTop: 24, alignItems: 'center' },
  legalLinksCompact: { marginTop: 16 },
  legalLinksTight: { marginTop: 12 },
  legalLink: { minHeight: 44, justifyContent: 'center', paddingVertical: 8 },
  legalLinkText: { color: colors.surface, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.75 },
});
