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
import { AppColors } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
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
            <Text style={AppTypography.titleMedium}>
              {title ?? strings.locationModalTitle}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={20} color={AppColors.secondaryText} />
            </TouchableOpacity>
          </View>
          <Text style={[AppTypography.bodySmall, styles.subtitle]}>
            {subtitle ?? strings.locationModalSubtitle}
          </Text>

          <View style={styles.searchWrap}>
            <Ionicons name="search-outline" size={16} color={AppColors.secondaryText} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={strings.locationSearchPlaceholder}
              placeholderTextColor={AppColors.tertiaryText}
              style={styles.searchInput}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={16} color={AppColors.secondaryText} />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            ItemSeparatorComponent={() => <View style={styles.divider} />}
            renderItem={({ item }) => {
              const isSelected = item.id === selectedId;
              return (
                <TouchableOpacity
                  style={styles.row}
                  onPress={() => {
                    onSelect(item);
                    setQuery('');
                    onClose();
                  }}
                >
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'location-outline'}
                    size={18}
                    color={isSelected ? AppColors.emberVermilion : AppColors.secondaryText}
                    style={styles.rowIcon}
                  />
                  <View style={styles.rowText}>
                    <Text
                      style={[
                        styles.rowTitle,
                        isSelected && { fontWeight: '700', color: AppColors.primaryText },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text style={[AppTypography.bodySmall, styles.coords]}>
                      {item.region} • {item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°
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

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: AppColors.surfaceCard,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    maxHeight: '76%',
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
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
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: AppColors.primaryText,
    paddingVertical: 0,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.hairlineBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  rowIcon: {
    marginRight: 12,
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: AppColors.primaryText,
    marginBottom: 2,
  },
  coords: {
    fontVariant: ['tabular-nums'],
  },
});
