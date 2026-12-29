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
import { CALENDAR_COLOR_SWATCHES } from '../data/fallbackData';
import { COLORS, RADIUS } from '../theme/tokens';
import {
  CalendarConfig,
  CalendarDesign,
  CalendarProviderType,
  CalendarSource,
} from '../types/launcher';
import { FocusableCard } from './FocusableCard';

const CALENDAR_DESIGNS: Array<{ id: CalendarDesign; label: string }> = [
  { id: 'full', label: 'Full Month' },
  { id: 'horizontal', label: 'Horizontal Dates' },
  { id: 'next-event', label: 'Next Event Only' },
  { id: 'agenda', label: 'Upcoming Agenda' },
];

const PROVIDER_OPTIONS: Array<{ id: CalendarProviderType; label: string }> = [
  { id: 'ics', label: 'Secret iCal (.ics)' },
  { id: 'google-api', label: 'Google API' },
  { id: 'demo', label: 'Demo Events' },
];

interface CalendarSettingsModalProps {
  visible: boolean;
  calendarConfig: CalendarConfig;
  eventsCount: number;
  loading: boolean;
  error: string | null;
  errorsById: Record<string, string>;
  lastSyncedAt: string | null;
  onClose: () => void;
  onUpdateCalendarConfig: (next: CalendarConfig) => void;
  onSyncNow: () => void;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Not synced yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently synced';
  const hh = String(date.getHours() % 12 || 12);
  const mm = String(date.getMinutes()).padStart(2, '0');
  const period = date.getHours() >= 12 ? 'PM' : 'AM';
  return `Last synced ${hh}:${mm} ${period}`;
}

export function CalendarSettingsModal({
  visible,
  calendarConfig,
  eventsCount,
  loading,
  error,
  errorsById,
  lastSyncedAt,
  onClose,
  onUpdateCalendarConfig,
  onSyncNow,
}: CalendarSettingsModalProps) {
  const [provider, setProvider] = useState<CalendarProviderType>('ics');
  const [nameDraft, setNameDraft] = useState('');
  const [colorDraft, setColorDraft] = useState<string>(CALENDAR_COLOR_SWATCHES[0]);
  const [icsDraft, setIcsDraft] = useState('');
  const [calIdDraft, setCalIdDraft] = useState('primary');
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [tokenDraft, setTokenDraft] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const activeCount = calendarConfig.calendars.filter((c) => c.enabled).length;

  const handleSelectDesign = (design: CalendarDesign) => {
    onUpdateCalendarConfig({
      ...calendarConfig,
      design,
    });
  };

  const handleToggleCalendar = (id: string) => {
    onUpdateCalendarConfig({
      ...calendarConfig,
      calendars: calendarConfig.calendars.map((cal) =>
        cal.id === id ? { ...cal, enabled: !cal.enabled } : cal
      ),
    });
  };

  const handleRemoveCalendar = (id: string) => {
    onUpdateCalendarConfig({
      ...calendarConfig,
      calendars: calendarConfig.calendars.filter((cal) => cal.id !== id),
    });
  };

  const handleAddCalendar = () => {
    setFormError(null);
    const trimmedName =
      nameDraft.trim() ||
      (provider === 'demo'
        ? `Demo Calendar ${calendarConfig.calendars.length + 1}`
        : provider === 'ics'
        ? `Google iCal ${calendarConfig.calendars.length + 1}`
        : `Google API ${calendarConfig.calendars.length + 1}`);

    if (provider === 'ics' && !icsDraft.trim()) {
      setFormError('Paste your Secret iCal (.ics) URL before adding.');
      return;
    }

    if (provider === 'google-api' && !apiKeyDraft.trim() && !tokenDraft.trim()) {
      setFormError('Enter a Google API Key or OAuth Access Token.');
      return;
    }

    const newSource: CalendarSource = {
      id: `cal-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: trimmedName,
      sourceType: provider,
      enabled: true,
      color: colorDraft,
      icsUrl: provider === 'ics' ? icsDraft.trim() : undefined,
      googleCalendarId:
        provider === 'google-api' ? calIdDraft.trim() || 'primary' : undefined,
      googleApiKey: provider === 'google-api' ? apiKeyDraft.trim() : undefined,
      googleAccessToken: provider === 'google-api' ? tokenDraft.trim() : undefined,
    };

    onUpdateCalendarConfig({
      ...calendarConfig,
      calendars: [...calendarConfig.calendars, newSource],
    });

    const nextSwatchIdx =
      (CALENDAR_COLOR_SWATCHES.indexOf(colorDraft as any) + 1) %
      CALENDAR_COLOR_SWATCHES.length;
    setNameDraft('');
    setIcsDraft('');
    setCalIdDraft('primary');
    setApiKeyDraft('');
    setTokenDraft('');
    setColorDraft(CALENDAR_COLOR_SWATCHES[nextSwatchIdx]);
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
              <Ionicons name="calendar-outline" size={21} color={COLORS.accentBlue} />
              <Text style={styles.title}>Calendar Settings</Text>
            </View>
            <View style={styles.headerActions}>
              <FocusableCard
                focusScale={1.05}
                onPress={onSyncNow}
                style={styles.syncHeaderBtn}
                focusedStyle={styles.btnFocused}
                accessibilityLabel="Sync all calendars now"
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.accentBlue} />
                ) : (
                  <Ionicons name="sync" size={14} color={COLORS.accentBlue} />
                )}
                <Text style={styles.syncHeaderText}>Sync Now</Text>
              </FocusableCard>

              <FocusableCard
                hasTVPreferredFocus
                focusScale={1.08}
                onPress={onClose}
                style={styles.closeBtn}
                focusedStyle={styles.btnFocused}
                accessibilityLabel="Close calendar settings"
              >
                <Ionicons name="close" size={20} color={COLORS.textPrimary} />
              </FocusableCard>
            </View>
          </View>

          <View style={styles.statusBar}>
            <Ionicons name="time-outline" size={14} color={COLORS.accentEmerald} />
            <Text style={styles.statusText} numberOfLines={2}>
              Auto-syncs every hour · {activeCount} active · {eventsCount} event
              {eventsCount === 1 ? '' : 's'} · {formatSyncTime(lastSyncedAt)}
            </Text>
          </View>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            <Text style={styles.sectionLabel}>WIDGET DESIGN</Text>
            <View style={styles.pillGrid}>
              {CALENDAR_DESIGNS.map((option) => {
                const active = calendarConfig.design === option.id;
                return (
                  <FocusableCard
                    key={option.id}
                    focusScale={1.04}
                    onPress={() => handleSelectDesign(option.id)}
                    style={[styles.pill, active && styles.pillActive]}
                    focusedStyle={styles.btnFocused}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {option.label}
                    </Text>
                  </FocusableCard>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>
              CONNECTED CALENDARS ({calendarConfig.calendars.length})
            </Text>
            {calendarConfig.calendars.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  No calendars connected yet. Add one or more calendars below.
                </Text>
              </View>
            ) : (
              <View style={styles.calendarList}>
                {calendarConfig.calendars.map((cal) => {
                  const sourceError = errorsById[cal.id];
                  const typeLabel =
                    cal.sourceType === 'ics'
                      ? 'iCal'
                      : cal.sourceType === 'google-api'
                      ? 'Google API'
                      : 'Demo';
                  return (
                    <View
                      key={cal.id}
                      style={[
                        styles.calRow,
                        !cal.enabled && styles.calRowDisabled,
                      ]}
                    >
                      <View
                        style={[styles.calColorDot, { backgroundColor: cal.color }]}
                      />
                      <View style={styles.calMeta}>
                        <View style={styles.calTitleRow}>
                          <Text style={styles.calName} numberOfLines={1}>
                            {cal.name}
                          </Text>
                          <View style={styles.typeBadge}>
                            <Text style={styles.typeBadgeText}>{typeLabel}</Text>
                          </View>
                        </View>
                        {sourceError ? (
                          <Text style={styles.calError} numberOfLines={2}>
                            {sourceError}
                          </Text>
                        ) : (
                          <Text style={styles.calSub} numberOfLines={1}>
                            {cal.sourceType === 'ics'
                              ? cal.icsUrl
                              : cal.sourceType === 'google-api'
                              ? cal.googleCalendarId || 'primary'
                              : 'Built-in preview events'}
                          </Text>
                        )}
                      </View>

                      <View style={styles.calActions}>
                        <FocusableCard
                          focusScale={1.06}
                          onPress={() => handleToggleCalendar(cal.id)}
                          style={styles.calActionBtn}
                          focusedStyle={styles.btnFocused}
                          accessibilityLabel={
                            cal.enabled ? `Pause ${cal.name}` : `Enable ${cal.name}`
                          }
                        >
                          <Ionicons
                            name={cal.enabled ? 'eye-outline' : 'eye-off-outline'}
                            size={16}
                            color={cal.enabled ? COLORS.accentEmerald : COLORS.textMuted}
                          />
                        </FocusableCard>

                        <FocusableCard
                          focusScale={1.06}
                          onPress={() => handleRemoveCalendar(cal.id)}
                          style={styles.calActionBtn}
                          focusedStyle={styles.btnFocused}
                          accessibilityLabel={`Remove ${cal.name}`}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={16}
                            color={COLORS.danger}
                          />
                        </FocusableCard>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            <Text style={styles.sectionLabel}>ADD CALENDAR</Text>
            <View style={styles.pillGrid}>
              {PROVIDER_OPTIONS.map((opt) => {
                const active = provider === opt.id;
                return (
                  <FocusableCard
                    key={opt.id}
                    focusScale={1.04}
                    onPress={() => {
                      setProvider(opt.id);
                      setFormError(null);
                    }}
                    style={[styles.pill, active && styles.pillActive]}
                    focusedStyle={styles.btnFocused}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {opt.label}
                    </Text>
                  </FocusableCard>
                );
              })}
            </View>

            <View style={styles.formStack}>
              <TextInput
                value={nameDraft}
                onChangeText={setNameDraft}
                placeholder="Calendar Name (e.g. Personal, Work, Family)"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
              />

              <View style={styles.colorRow}>
                <Text style={styles.colorLabel}>Color:</Text>
                {CALENDAR_COLOR_SWATCHES.map((swatch) => {
                  const selected = colorDraft === swatch;
                  return (
                    <FocusableCard
                      key={swatch}
                      focusScale={1.15}
                      onPress={() => setColorDraft(swatch)}
                      style={[
                        styles.swatchBtn,
                        { backgroundColor: swatch },
                        selected && styles.swatchSelected,
                      ]}
                      accessibilityLabel={`Select color ${swatch}`}
                    >
                      {selected ? (
                        <Ionicons name="checkmark" size={13} color={COLORS.background} />
                      ) : null}
                    </FocusableCard>
                  );
                })}
              </View>

              {provider === 'ics' ? (
                <>
                  <Text style={styles.helperText}>
                    Google Calendar → Settings → Integrate calendar → copy &quot;Secret address in iCal format&quot;.
                  </Text>
                  <TextInput
                    value={icsDraft}
                    onChangeText={setIcsDraft}
                    placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </>
              ) : null}

              {provider === 'google-api' ? (
                <>
                  <Text style={styles.helperText}>
                    Use a Google Calendar ID (default: primary) with an API Key (public) or OAuth Access Token (private).
                  </Text>
                  <TextInput
                    value={calIdDraft}
                    onChangeText={setCalIdDraft}
                    placeholder="Calendar ID (default: primary)"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TextInput
                    value={apiKeyDraft}
                    onChangeText={setApiKeyDraft}
                    placeholder="Google API Key (optional if using OAuth token)"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TextInput
                    value={tokenDraft}
                    onChangeText={setTokenDraft}
                    placeholder="OAuth Access Token (optional)"
                    placeholderTextColor={COLORS.textMuted}
                    style={styles.input}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </>
              ) : null}

              {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

              <FocusableCard
                focusScale={1.03}
                onPress={handleAddCalendar}
                style={styles.addBtn}
                focusedStyle={styles.addBtnFocused}
              >
                <Ionicons name="add-circle" size={18} color={COLORS.background} />
                <Text style={styles.addBtnText}>Add Calendar</Text>
              </FocusableCard>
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
    backgroundColor: 'rgba(5, 7, 12, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 680,
    maxHeight: '88%',
    backgroundColor: '#101521',
    borderRadius: RADIUS.banner,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  syncHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
  },
  syncHeaderText: {
    color: COLORS.accentBlue,
    fontSize: 12.5,
    fontWeight: '600',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(52, 211, 153, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.25)',
    marginBottom: 6,
  },
  statusText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    flex: 1,
  },
  scrollBody: {
    paddingBottom: 10,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 16,
    marginBottom: 10,
  },
  pillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassSubtle,
    borderColor: COLORS.borderSubtle,
  },
  pillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
  },
  pillText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '500',
  },
  pillTextActive: {
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  btnFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  emptyBox: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.glassSubtle,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 12.5,
  },
  calendarList: {
    gap: 8,
  },
  calRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  calRowDisabled: {
    opacity: 0.5,
  },
  calColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
  },
  calMeta: {
    flex: 1,
    minWidth: 0,
  },
  calTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calName: {
    color: COLORS.textPrimary,
    fontSize: 13.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  typeBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  calSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  calError: {
    color: COLORS.danger,
    fontSize: 11,
    marginTop: 2,
  },
  calActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calActionBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formStack: {
    marginTop: 10,
    gap: 10,
  },
  input: {
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    color: COLORS.textPrimary,
    fontSize: 13.5,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  colorLabel: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '500',
  },
  swatchBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'transparent',
  },
  swatchSelected: {
    borderColor: COLORS.textPrimary,
    borderWidth: 2,
  },
  helperText: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 4,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.textPrimary,
  },
  addBtnFocused: {
    backgroundColor: COLORS.accentBlue,
  },
  addBtnText: {
    color: COLORS.background,
    fontSize: 14,
    fontWeight: '700',
  },
});
