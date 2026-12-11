import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useAppTheme, useThemeStyles, type ThemeColors } from '../../../core/theme/AppThemeContext';
import { useFireguard } from '../../../state/FireguardContext';
import {
  DEFAULT_LOCATION_PRESETS,
  LocationPreset,
} from '../../profile/data/locationPreset';

interface LocationSelectorModalProps {
  visible: boolean;
  onClose: () => void;
  selectedId: string;
  onSelect: (preset: LocationPreset) => void;
  title?: string;
  subtitle?: string;
}

export const LocationSelectorModal: React.FC<LocationSelectorModalProps> = ({
  visible,
  onClose,
  selectedId,
  onSelect,
  title,
  subtitle,
}) => {
  const { colors, typography } = useAppTheme();
  const styles = useThemeStyles(createStyles);
  const { strings } = useFireguard();
  const { width } = useWindowDimensions();
  const isWide = width >= 640;
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DEFAULT_LOCATION_PRESETS;
    return DEFAULT_LOCATION_PRESETS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.region.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, isWide && styles.backdropCentered]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.sheet, isWide && styles.sheetCentered]}
          onPress={() => {}}
        >
          <View style={styles.header}>
              <Text style={typography.titleMedium}>
              {title ?? strings.locationModalTitle}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={6}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel={strings.isId ? 'Tutup' : 'Close'}
            >
              <Ionicons name="close" size={20} color={colors.secondaryText} />
            </TouchableOpacity>
          </View>
          <Text style={[typography.bodySmall, styles.subtitle]}>
            {subtitle ?? strings.locationModalSubtitle}
          </Text>

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color={colors.secondaryText} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={strings.locationSearchPlaceholder}
              placeholderTextColor={colors.tertiaryText}
              style={[styles.searchInput, { color: colors.primaryText }]}
              accessibilityLabel={strings.locationSearchPlaceholder}
            />
            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={strings.isId ? 'Hapus pencarian' : 'Clear search'}
              >
                <Ionicons name="close-circle" size={16} color={colors.secondaryText} />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            ItemSeparatorComponent={() => <View style={styles.divider} />}
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                {strings.isId
                  ? 'Kota tidak ditemukan. Coba nama lain.'
                  : 'No city found. Try another name.'}
              </Text>
            }
            renderItem={({ item }) => {
              const isSelected = item.id === selectedId;
              return (
                <TouchableOpacity
                  style={styles.row}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => {
                    onSelect(item);
                    setQuery('');
                    onClose();
                  }}
                >
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'location-outline'}
                    size={18}
                    color={isSelected ? colors.emberVermilion : colors.secondaryText}
                    style={styles.rowIcon}
                  />
                  <View style={styles.rowText}>
                    <Text
                      style={[
                        styles.rowTitle,
                        isSelected && { fontWeight: '700', color: colors.primaryText },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text style={[typography.bodySmall, styles.coords]}>
                      {item.region}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: colors.surfaceCard,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    maxHeight: '76%',
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
  },
  sheetCentered: {
    width: '100%',
    maxWidth: 500,
    borderRadius: 14,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 12,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    paddingHorizontal: 12,
    minHeight: 48,
    gap: 8,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  divider: {
    height: 1,
    backgroundColor: colors.hairlineBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    minHeight: 56,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10,
  },
  emptyText: {
    paddingVertical: 24,
    textAlign: 'center',
    fontSize: 14,
    color: colors.secondaryText,
  },
  rowIcon: {
    marginRight: 12,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
    color: colors.primaryText,
  },
  coords: {
    fontVariant: ['tabular-nums'],
  },
});
