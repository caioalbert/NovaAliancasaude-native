import { useRouter, type Href } from 'expo-router';
import { useEffect, useRef, useState, type Ref } from 'react';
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

const INVALID_LOGIN_MESSAGE = 'CPF ou senha incorreto.';

type LoginFieldProps = TextInputProps & {
  label: string;
  icon: 'card-outline' | 'lock-closed-outline';
  inputRef?: Ref<TextInput>;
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

export default function LoginScreen({ firstAccess = false }: { firstAccess?: boolean } = {}) {
  const router = useRouter();
  const [eligible, setEligible] = useState(false);
  const { login, requestInitialPassword, checkFirstAccess, biometricLabel, biometricEnabled, unlockWithBiometrics, pendingPasswordSetup, setPersonalPassword } = useAuth();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const availableHeight = height - insets.top - insets.bottom;
  const compact = availableHeight < 740;
  const tight = availableHeight < 620;
  const logoSize = Math.min(
    width - (tight ? 40 : 56),
    (pendingPasswordSetup || firstAccess) ? 160 : tight ? Math.max(140, (availableHeight - 438) / 0.56) : compact ? 272 : 320,
  );
  const passwordRef = useRef<TextInput>(null);
  const confirmationRef = useRef<TextInput>(null);
  const [cpf, setCpf] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [newPasswordVisible, setNewPasswordVisible] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [retryAt, setRetryAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    const update = () => setRemaining(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [retryAt]);

  const submit = async (requestPassword = false) => {
    if (isLoading) return;
    setError('');
    setPasswordVisible(false);
    setNewPasswordVisible(false);
    setConfirmationVisible(false);
    const cleanCpf = cpfDigits(cpf);
    if (cleanCpf.length !== 11) { setError(!pendingPasswordSetup && !requestPassword ? INVALID_LOGIN_MESSAGE : 'Informe um CPF válido com 11 dígitos.'); return; }
    if (pendingPasswordSetup && newPassword.normalize('NFC') !== confirmation.normalize('NFC')) { setError('As senhas não coincidem.'); return; }
    setIsLoading(true);
    try {
      if (pendingPasswordSetup) {
        await setPersonalPassword(newPassword, confirmation);
        setNewPassword(''); setConfirmation('');
      } else if (requestPassword) {
        const result = await requestInitialPassword({ cpf: cleanCpf });
        setMessage(result.message); setRetryAt(Date.now() + 60_000);
      } else {
        if (firstAccess && !eligible) {
          const result = await checkFirstAccess(cleanCpf);
          setEligible(result.eligible); if (!result.eligible) setError(result.message || 'Não foi possível iniciar o primeiro acesso.');
        } else await login({ cpf: cleanCpf, password, firstAccess });
        setPassword(''); setMessage('');
      }
    } catch (err) {
      const invalidCredentials = !pendingPasswordSetup && !requestPassword
        && err instanceof ApiError && [400, 401, 403, 404, 422].includes(err.status);
      setError(invalidCredentials ? INVALID_LOGIN_MESSAGE : err instanceof ApiError ? err.message : 'Erro ao conectar com o servidor. Verifique sua internet e tente novamente.');
    } finally { setIsLoading(false); }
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
                <Text style={styles.setupHint}>Crie uma senha diferente, com pelo menos 15 caracteres. Você pode usar uma frase.</Text>
                <LoginField
                  label="Nova senha" icon="lock-closed-outline" secureTextEntry={!newPasswordVisible}
                  visible={newPasswordVisible} onToggleVisibility={() => setNewPasswordVisible(v => !v)}
                  autoFocus value={newPassword} onChangeText={setNewPassword} placeholder="Crie sua nova senha"
                  autoComplete="new-password" textContentType="newPassword" autoCapitalize="none" autoCorrect={false}
                  maxLength={512} editable={!isLoading} returnKeyType="next" onSubmitEditing={() => confirmationRef.current?.focus()}
                />
                <LoginField
                  inputRef={confirmationRef} label="Confirmar nova senha" icon="lock-closed-outline"
                  secureTextEntry={!confirmationVisible} visible={confirmationVisible} onToggleVisibility={() => setConfirmationVisible(v => !v)}
                  value={confirmation} onChangeText={setConfirmation} placeholder="Digite a nova senha novamente"
                  autoComplete="new-password" textContentType="newPassword" autoCapitalize="none" autoCorrect={false}
                  maxLength={512} editable={!isLoading} returnKeyType="done" onSubmitEditing={() => void submit()}
                />
              </>
            ) : (
              <>
                {firstAccess && <View style={{ marginBottom: 16 }}><Text style={{ color: '#FFF', fontSize: 22, fontWeight: '700' }}>Primeiro acesso</Text><Text style={{ color: '#CCD6E4', marginTop: 8 }}>Informe seu CPF para validar seu cadastro. Depois, use a senha temporária recebida.</Text></View>}
              <LoginField
                  label="CPF" icon="card-outline" value={cpf} onChangeText={t => { setCpf(formatCpf(t)); setEligible(false); setPassword(''); setError(''); }}
                  placeholder="000.000.000-00" keyboardType="number-pad" maxLength={14} editable={!isLoading}
                  autoComplete="username" textContentType="username" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()}
                />
                {(!firstAccess || eligible) && <LoginField
                  inputRef={passwordRef} label={firstAccess ? "Senha temporária" : "Senha"} icon="lock-closed-outline" secureTextEntry={!passwordVisible}
                  visible={passwordVisible} onToggleVisibility={() => setPasswordVisible(v => !v)}
                  value={password} onChangeText={setPassword} placeholder="Digite sua senha" autoComplete="current-password"
                  textContentType="password" autoCapitalize="none" autoCorrect={false} maxLength={512} editable={!isLoading}
                  returnKeyType="done" onSubmitEditing={() => void submit()}
                />}
                {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message} A senha temporária é válida até o primeiro uso.</Text> : null}
              </>
            )}
            {error ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
            <Pressable
              accessibilityRole="button" accessibilityState={{ disabled: isLoading, busy: isLoading }}
              style={({ pressed }) => [styles.button, compact && styles.buttonCompact, tight && styles.buttonTight, pressed && styles.buttonPressed, isLoading && styles.disabled]}
              onPress={() => void submit()} disabled={isLoading}
            >
              {isLoading ? <ActivityIndicator color={colors.surface} accessibilityLabel="Aguarde" /> : <Text style={styles.buttonText}>{pendingPasswordSetup ? 'Salvar senha e continuar' : firstAccess && !eligible ? 'Validar CPF' : firstAccess ? 'Validar senha temporária' : 'Entrar'}</Text>}
            </Pressable>
            {!pendingPasswordSetup ? (
              <View style={[styles.helpLinks, compact && styles.helpLinksCompact]}>
                {(!firstAccess || eligible) && <Pressable accessibilityRole="button" onPress={() => void submit(true)} disabled={isLoading || remaining > 0} style={styles.helpLink}><Text style={styles.helpLinkText}>{remaining ? `Aguarde ${remaining}s` : firstAccess ? 'Solicitar senha temporária' : 'Esqueceu a senha?'}</Text></Pressable>}
              <Pressable accessibilityRole="button" onPress={() => router.push((firstAccess ? '/login' : '/primeiro-acesso') as Href)} style={styles.helpLink}><Text style={styles.helpLinkText}>{firstAccess ? 'Voltar para entrar' : 'Primeiro acesso?'}</Text></Pressable>
              {!firstAccess && biometricEnabled && biometricLabel && <Pressable accessibilityRole="button" style={styles.helpLink} disabled={isLoading} onPress={async () => { if (isLoading) return; setIsLoading(true); setError(''); try { await unlockWithBiometrics(); } catch { setError('Não foi possível desbloquear. Tente novamente ou entre com CPF e senha.'); } finally { setIsLoading(false); } }}><Text style={styles.helpLinkText}>Entrar com {biometricLabel}</Text></Pressable>}
                {remaining > 0 ? <Text accessibilityLiveRegion="polite" style={styles.cooldown}>Solicitar outra senha em {remaining}s</Text> : null}
              </View>
            ) : <Text style={styles.message}>Se esta etapa expirar, solicite uma nova senha temporária na tela de acesso.</Text>}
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
