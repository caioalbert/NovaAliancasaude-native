import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

const logoAsset = require('@/assets/images/logo-nova-alianca.png');

// Obtém as dimensões reais do PNG para calcular a proporção correta.
const assetSource = Image.resolveAssetSource(logoAsset);
const ASPECT_RATIO = assetSource.width && assetSource.height
  ? assetSource.width / assetSource.height
  : 1.65; // fallback seguro caso resolveAssetSource não tenha dimensões ainda

type Props = {
  /** Largura da logo em dp. A altura é calculada pela proporção natural do PNG. */
  width?: number;
  style?: StyleProp<ViewStyle>;
};

export function NovaAliancaLogo({ width = 240, style }: Props) {
  const height = width / ASPECT_RATIO;
  return (
    <View style={[styles.wrap, { width }, style]}>
      <Image
        source={logoAsset}
        style={{ width, height }}
        resizeMode="contain"
        accessibilityLabel="Nova Aliança Saúde"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    alignItems: 'center',
  },
});
