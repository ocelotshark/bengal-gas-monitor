import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { useFeedback } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { addItem, getList, removeItem, renameItem } from '@/db/lists';
import type { ListItem } from '@/db/types';
import { isListKind, LIST_META } from '@/lib/lists';
import { colors, radius, TOUCH } from '@/theme';

export default function ListScreen() {
  const params = useLocalSearchParams<{ list: string }>();
  const kind = isListKind(params.list) ? params.list : 'staff';
  const meta = LIST_META[kind];
  const { confirm, toast } = useFeedback();

  const [items, setItems] = useState<ListItem[]>([]);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');

  const load = useCallback(async () => {
    const list = await getList(kind);
    list.sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true, sensitivity: 'base' }));
    setItems(list);
  }, [kind]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => undefined);
    }, [load])
  );

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? items.filter((i) => i.value.toLowerCase().includes(q)) : items;
  }, [items, filter]);

  async function onAdd() {
    try {
      await addItem(kind, draft);
      toast(`Added “${draft.trim()}”`);
      setDraft('');
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not add.', 'error');
    }
  }

  async function onRename(id: number) {
    try {
      await renameItem(id, editValue);
      setEditing(null);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not rename.', 'error');
    }
  }

  async function onRemove(item: ListItem) {
    const ok = await confirm({
      title: `Remove “${item.value}”?`,
      message: 'It will stop appearing as a suggestion. Past log records are not changed.',
      confirm: 'Remove',
      destructive: true,
      icon: 'trash-outline',
    });
    if (!ok) return;
    await removeItem(item.id);
    await load();
  }

  return (
    <Screen title={meta.title} subtitle={meta.text} scroll={false}>
      <View style={styles.wrap}>
        <View style={styles.addRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={`Add ${meta.singular} — ${meta.placeholder.toLowerCase()}`}
            placeholderTextColor={colors.textDim}
            style={styles.input}
            onSubmitEditing={onAdd}
            returnKeyType="done"
            autoCapitalize={kind === 'asset' ? 'none' : 'words'}
            keyboardType={kind === 'asset' ? 'number-pad' : 'default'}
            selectionColor={colors.accent}
          />
          <Button label="Add" icon="add" onPress={onAdd} disabled={!draft.trim()} style={styles.addBtn} />
        </View>
        {items.length > 8 ? (
          <View style={styles.search}>
            <Icon name="search" color={colors.textDim} size={20} />
            <TextInput
              value={filter}
              onChangeText={setFilter}
              placeholder={`Search ${items.length} ${meta.title.toLowerCase()}`}
              placeholderTextColor={colors.textDim}
              style={styles.searchInput}
              selectionColor={colors.accent}
            />
          </View>
        ) : null}
        <FlatList
          data={shown}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.empty}>
              {filter ? 'No matches.' : `No ${meta.title.toLowerCase()} yet. They’ll be added automatically as you use the forms.`}
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.row}>
              {editing === item.id ? (
                <>
                  <TextInput
                    value={editValue}
                    onChangeText={setEditValue}
                    autoFocus
                    style={[styles.input, styles.flex]}
                    onSubmitEditing={() => onRename(item.id)}
                    selectionColor={colors.accent}
                  />
                  <Button label="Save" onPress={() => onRename(item.id)} />
                  <Button label="Cancel" variant="ghost" onPress={() => setEditing(null)} />
                </>
              ) : (
                <>
                  <View style={styles.flex}>
                    <Text style={styles.value}>{item.value}</Text>
                    <Text style={styles.meta}>
                      {item.use_count ? `Used ${item.use_count} time${item.use_count === 1 ? '' : 's'}` : 'Not used yet'}
                    </Text>
                  </View>
                  <IconBtn
                    icon="pencil"
                    label="Rename"
                    onPress={() => {
                      setEditing(item.id);
                      setEditValue(item.value);
                    }}
                  />
                  <IconBtn icon="trash-outline" label="Remove" danger onPress={() => onRemove(item)} />
                </>
              )}
            </View>
          )}
        />
      </View>
    </Screen>
  );
}

function IconBtn({ icon, label, onPress, danger }: { icon: 'pencil' | 'trash-outline'; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: colors.surfacePressed }]}
    >
      <Icon name={icon} size={22} color={danger ? colors.danger : colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { flex: 1, gap: 14, maxWidth: 860, width: '100%', alignSelf: 'center' },
  addRow: { flexDirection: 'row', gap: 12 },
  addBtn: { minWidth: 120 },
  input: {
    flex: 1,
    minHeight: TOUCH,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgDeep,
    color: colors.text,
    fontSize: 18,
    paddingHorizontal: 16,
  },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.surface },
  searchInput: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 },
  list: { paddingBottom: 40, borderRadius: radius.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    minHeight: 68,
  },
  value: { color: colors.text, fontSize: 18, fontWeight: '600' },
  meta: { color: colors.textDim, fontSize: 13 },
  iconBtn: { width: 52, height: 52, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  empty: { color: colors.textMuted, fontSize: 16, textAlign: 'center', paddingVertical: 40 },
});
