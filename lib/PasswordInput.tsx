import { useState } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

// A password field with an eye button that toggles visibility. Takes the same
// props as TextInput; `style` is the screen's normal input style.
export default function PasswordInput({ style, ...props }: TextInputProps) {
  const [visible, setVisible] = useState(false);
  const { marginBottom } = StyleSheet.flatten(style) ?? {};

  return (
    <View style={[styles.wrap, { marginBottom }]}>
      <TextInput
        {...props}
        style={[style, styles.input]}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TouchableOpacity
        style={styles.eye}
        onPress={() => setVisible((v) => !v)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
      >
        <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.inkSoft} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    justifyContent: 'center',
  },
  input: {
    paddingRight: 48,
    marginBottom: 0,
  },
  eye: {
    position: 'absolute',
    right: 12,
  },
});
