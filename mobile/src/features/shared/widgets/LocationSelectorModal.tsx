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
              <Ionicons name="close" size={22} color={AppColors.primaryText} />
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
              placeholderTextColor={AppColors.secondaryText}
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
                    name={isSelected ? 'checkmark-circle' : 'location-outline'}
                    size={20}
                    color={isSelected ? AppColors.primaryForest : AppColors.secondaryText}
                    style={styles.rowIcon}
                  />
                  <View style={styles.rowText}>
                    <Text
                      style={[
                        styles.rowTitle,
                        isSelected && { fontWeight: '700', color: AppColors.primaryForest },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text style={AppTypography.bodySmall}>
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
    backgroundColor: 'rgba(10, 14, 19, 0.65)',
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: AppColors.cardBg,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    maxHeight: '75%',
    borderWidth: 1,
    borderColor: AppColors.borderSubtle,
  },
  sheetCentered: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 18,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.warmOffWhite,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppColors.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: AppColors.primaryText,
    paddingVertical: 0,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.dividerColor,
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
});
