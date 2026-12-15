import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { GlassBackground } from '@/components/GlassBackground';
import { GlassCard } from '@/components/GlassCard';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ScreenHeader } from '@/components/ScreenHeader';
import { addMemory, deleteMemory, listMemory, updateMemory } from '@/db/memory';
import type { MemoryItem, MemoryKind } from '@/db/types';
import { colors } from '@/theme/colors';
import { shared } from '@/theme/styles';

const LABELS: Record<MemoryKind, string> = {
  asset: 'Assets',
  issuer: 'RECEIVED BY',
  receiver: 'ISSUED TO',
  project: 'Projects',
};

function isMemoryKind(value: string): value is MemoryKind {
  return ['asset', 'issuer', 'receiver', 'project'].includes(value);
}

export default function ManageMemoryScreen() {
  const params = useLocalSearchParams<{ kind: string }>();
  const kind = isMemoryKind(String(params.kind)) ? (params.kind as MemoryKind) : 'asset';
  const [items, setItems] = useState<MemoryItem[]>([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const load = useCallback(async () => {
    setItems(await listMemory(kind));
  }, [kind]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => undefined);
    }, [load])
  );

  async function onAdd() {
    try {
      await addMemory(kind, draft);
      setDraft('');
      await load();
    } catch (err) {
      Alert.alert('Add failed', err instanceof Error ? err.message : 'Unknown error');
    }
  }

  async function onSaveEdit(id: number) {
    try {
      await updateMemory(id, editValue);
      setEditingId(null);
      await load();
    } catch (err) {
      Alert.alert('Update failed', err instanceof Error ? err.message : 'Unknown error');
    }
  }

  function onDelete(item: MemoryItem) {
    Alert.alert('Delete', `Remove “${item.value}”?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteMemory(item.id);
          await load();
        },
      },
    ]);
  }

  return (
    <GlassBackground>
      <View style={styles.content}>
        <ScreenHeader title={LABELS[kind]} subtitle="Settings memory" />
        <GlassCard style={styles.card}>
          <Text style={shared.label}>Add new</Text>
          <View style={styles.addRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={`New ${kind}`}
              placeholderTextColor={colors.textDim}
              style={[shared.input, styles.addInput]}
            />
            <PrimaryButton label="Add" onPress={onAdd} style={styles.addBtn} />
          </View>

          <FlatList
            data={items}
            keyExtractor={(item) => String(item.id)}
            style={styles.list}
            ListEmptyComponent={
              <Text style={styles.empty}>No saved {LABELS[kind].toLowerCase()} yet.</Text>
            }
            renderItem={({ item }) => (
              <View style={styles.row}>
                {editingId === item.id ? (
                  <TextInput
                    value={editValue}
                    onChangeText={setEditValue}
                    style={[shared.input, styles.editInput]}
                    autoFocus
                  />
                ) : (
                  <Text style={styles.value}>{item.value}</Text>
                )}
                <View style={styles.rowActions}>
                  {editingId === item.id ? (
                    <Pressable onPress={() => onSaveEdit(item.id)}>
                      <Text style={styles.link}>Save</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => {
                        setEditingId(item.id);
                        setEditValue(item.value);
                      }}
                    >
                      <Text style={styles.link}>Edit</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => onDelete(item)}>
                    <Text style={styles.delete}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            )}
          />
        </GlassCard>
      </View>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingVertical: 16,
  },
  card: {
    flex: 1,
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  addInput: {
    flex: 1,
  },
  addBtn: {
    minWidth: 100,
  },
  list: {
    flex: 1,
  },
  empty: {
    color: colors.textDim,
    paddingVertical: 20,
  },
  row: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.glassBorder,
    gap: 8,
  },
  value: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  editInput: {
    marginBottom: 4,
  },
  rowActions: {
    flexDirection: 'row',
    gap: 16,
  },
  link: {
    color: colors.accent,
    fontWeight: '700',
  },
  delete: {
    color: colors.danger,
    fontWeight: '700',
  },
});
