import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '@/theme/colors';
import { shared } from '@/theme/styles';

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  suggestions: string[];
  placeholder?: string;
  onSelectSuggestion?: (value: string) => void;
  hint?: string;
};

export function AutocompleteField({
  label,
  value,
  onChangeText,
  suggestions,
  placeholder,
  onSelectSuggestion,
  hint,
}: Props) {
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    const list = suggestions.filter((s) => (q ? s.toLowerCase().includes(q) : true));
    return list.slice(0, 8);
  }, [suggestions, value]);

  useEffect(() => {
    if (!value) setOpen(false);
  }, [value]);

  return (
    <View style={styles.wrap}>
      <Text style={shared.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(text) => {
          onChangeText(text);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        placeholderTextColor={colors.textDim}
        style={shared.input}
        autoCorrect={false}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {open && filtered.length > 0 ? (
        <View style={styles.dropdown}>
          <FlatList
            keyboardShouldPersistTaps="handled"
            data={filtered}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
                onPress={() => {
                  onChangeText(item);
                  onSelectSuggestion?.(item);
                  setOpen(false);
                }}
              >
                <Text style={styles.itemText}>{item}</Text>
              </Pressable>
            )}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 14,
    zIndex: 20,
  },
  hint: {
    color: colors.textDim,
    fontSize: 12,
    marginTop: 6,
  },
  dropdown: {
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(10, 28, 48, 0.96)',
    maxHeight: 180,
    overflow: 'hidden',
  },
  item: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
  },
  itemPressed: {
    backgroundColor: colors.accentSoft,
  },
  itemText: {
    color: colors.text,
    fontSize: 16,
  },
});
