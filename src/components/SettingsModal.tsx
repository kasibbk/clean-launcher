import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PRESET_CITIES } from '../data/fallbackData';
import { searchCities } from '../services/weatherService';
import { COLORS, RADIUS } from '../theme/tokens';
import { CityResult, LauncherSettings } from '../types/launcher';
import { FocusableCard } from './FocusableCard';

interface SettingsModalProps {
  visible: boolean;
  settings: LauncherSettings;
  isNative: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  onRefreshApps: () => void;
  onOpenSystemSettings: () => void;
}

export function SettingsModal({
  visible,
  settings,
  isNative,
  onClose,
  onUpdateSettings,
  onRefreshApps,
  onOpenSystemSettings,
}: SettingsModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchError('Enter at least 2 characters.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const found = await searchCities(trimmed);
      setResults(found);
      if (found.length === 0) {
        setSearchError('No matching cities found.');
      }
    } catch {
      setSearchError('Search unavailable offline. Pick a preset city below.');
    } finally {
      setSearching(false);
    }
  };

  const selectCity = (city: CityResult) => {
    onUpdateSettings({
      city: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
    });
    setResults([]);
    setQuery('');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <Ionicons name="options-outline" size={22} color={COLORS.accentBlue} />
              <Text style={styles.title}>Launcher Settings</Text>
            </View>
            <FocusableCard
              focusScale={1.08}
              onPress={onClose}
              style={styles.closeBtn}
              focusedStyle={styles.btnFocused}
              accessibilityLabel="Close settings"
            >
              <Ionicons name="close" size={20} color={COLORS.textPrimary} />
            </FocusableCard>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            <Text style={styles.sectionLabel}>DISPLAY & CLOCK</Text>
            <View style={styles.toggleRow}>
              <FocusableCard
                hasTVPreferredFocus
                focusScale={1.03}
                onPress={() =>
                  onUpdateSettings({
                    tempUnit: settings.tempUnit === 'C' ? 'F' : 'C',
                  })
                }
                style={styles.toggleCard}
                focusedStyle={styles.btnFocused}
              >
                <Text style={styles.toggleTitle}>Temperature</Text>
                <Text style={styles.toggleValue}>
                  {settings.tempUnit === 'C' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}
                </Text>
              </FocusableCard>

              <FocusableCard
                focusScale={1.03}
                onPress={() =>
                  onUpdateSettings({ use24Hour: !settings.use24Hour })
                }
                style={styles.toggleCard}
                focusedStyle={styles.btnFocused}
              >
                <Text style={styles.toggleTitle}>Clock Format</Text>
                <Text style={styles.toggleValue}>
                  {settings.use24Hour ? '24-Hour' : '12-Hour'}
                </Text>
              </FocusableCard>

              <FocusableCard
                focusScale={1.03}
                onPress={() =>
                  onUpdateSettings({ showSeconds: !settings.showSeconds })
                }
                style={styles.toggleCard}
                focusedStyle={styles.btnFocused}
              >
                <Text style={styles.toggleTitle}>Seconds</Text>
                <Text style={styles.toggleValue}>
                  {settings.showSeconds ? 'Shown' : 'Hidden'}
                </Text>
              </FocusableCard>
            </View>

            <Text style={styles.sectionLabel}>
              WEATHER LOCATION · {settings.city.toUpperCase()}
            </Text>
            <View style={styles.searchRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={handleSearch}
                placeholder="Search city (e.g. Paris, Delhi)..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                returnKeyType="search"
              />
              <FocusableCard
                focusScale={1.04}
                onPress={handleSearch}
                style={styles.searchBtn}
                focusedStyle={styles.searchBtnFocused}
              >
                {searching ? (
                  <ActivityIndicator size="small" color={COLORS.background} />
                ) : (
                  <Text style={styles.searchBtnText}>Search</Text>
                )}
              </FocusableCard>
            </View>

            {searchError ? (
              <Text style={styles.errorText}>{searchError}</Text>
            ) : null}

            {results.length > 0 ? (
              <View style={styles.resultsList}>
                {results.map((city, idx) => (
                  <FocusableCard
                    key={`${city.name}-${city.latitude}-${idx}`}
                    focusScale={1.02}
                    onPress={() => selectCity(city)}
                    style={styles.resultItem}
                    focusedStyle={styles.btnFocused}
                  >
                    <Text style={styles.resultText}>
                      {city.name}
                      {city.admin1 ? `, ${city.admin1}` : ''} · {city.country}
                    </Text>
                  </FocusableCard>
                ))}
              </View>
            ) : null}

            <View style={styles.presetGrid}>
              {PRESET_CITIES.map((city) => {
                const active = settings.city === city.name;
                return (
                  <FocusableCard
                    key={city.name}
                    focusScale={1.04}
                    onPress={() => selectCity(city)}
                    style={[styles.presetPill, active && styles.presetPillActive]}
                    focusedStyle={styles.btnFocused}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        active && styles.presetTextActive,
                      ]}
                    >
                      {city.name}
                    </Text>
                  </FocusableCard>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>SYSTEM</Text>
            <View style={styles.systemRow}>
              <FocusableCard
                focusScale={1.03}
                onPress={() => {
                  onRefreshApps();
                  onClose();
                }}
                style={styles.systemBtn}
                focusedStyle={styles.btnFocused}
              >
                <Ionicons name="refresh" size={18} color={COLORS.accentBlue} />
                <Text style={styles.systemBtnText}>Refresh Installed Apps</Text>
              </FocusableCard>

              {isNative ? (
                <FocusableCard
                  focusScale={1.03}
                  onPress={() => {
                    onOpenSystemSettings();
                    onClose();
                  }}
                  style={styles.systemBtn}
                  focusedStyle={styles.btnFocused}
                >
                  <Ionicons name="tv-outline" size={18} color={COLORS.textPrimary} />
                  <Text style={styles.systemBtnText}>Android TV Settings</Text>
                </FocusableCard>
              ) : null}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 12, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 680,
    maxHeight: '86%',
    backgroundColor: '#101521',
    borderRadius: RADIUS.banner,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 26,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 21,
    fontWeight: '600',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingBottom: 8,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 14,
    marginBottom: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  toggleCard: {
    flex: 1,
    minWidth: 160,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
  },
  toggleTitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: 4,
  },
  toggleValue: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  searchBtn: {
    height: 46,
    paddingHorizontal: 20,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnFocused: {
    backgroundColor: COLORS.accentBlue,
  },
  searchBtnText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 8,
  },
  resultsList: {
    marginTop: 10,
    gap: 6,
  },
  resultItem: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
  },
  resultText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '500',
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  presetPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassSubtle,
    borderColor: COLORS.borderSubtle,
  },
  presetPillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
  },
  presetText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  presetTextActive: {
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  systemRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  systemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
  },
  systemBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  btnFocused: {
    backgroundColor: COLORS.glassStrong,
  },
});
