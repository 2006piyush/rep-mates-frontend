import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { Button, Card, ProgressBar, SectionHeader } from './UI';

const ICON_MAP = {
  flash: 'flash',
  flame: 'flame',
  ribbon: 'ribbon',
  trophy: 'trophy',
  star: 'star',
  diamond: 'diamond',
  refresh: 'refresh',
  crown: 'shield-checkmark',
  people: 'people',
  medal: 'medal',
  heart: 'heart',
  restaurant: 'restaurant',
};

const TIER_STYLES = {
  BRONZE: { label: 'Bronze', color: '#E09F5A', bg: 'rgba(224, 159, 90, 0.14)', border: 'rgba(224, 159, 90, 0.45)' },
  SILVER: { label: 'Silver', color: '#CBD5E1', bg: 'rgba(203, 213, 225, 0.14)', border: 'rgba(203, 213, 225, 0.42)' },
  GOLD: { label: 'Gold', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.14)', border: 'rgba(251, 191, 36, 0.48)' },
  PLATINUM: { label: 'Platinum', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.14)', border: 'rgba(56, 189, 248, 0.48)' },
  LEGEND: { label: 'Legend', color: COLORS.accent, bg: COLORS.accentMuted, border: COLORS.accentBorder },
};

const ACTION_ROUTES = {
  LOG_WORKOUT: { label: 'Log a Workout', icon: 'barbell', route: '/profile/workouts' },
  CHALLENGES: { label: 'Explore Challenges', icon: 'flame', route: '/(tabs)/challenges' },
  REP_MATES: { label: 'Find Rep Mates', icon: 'people', route: '/rep-mates' },
  QUESTIONS: { label: 'Browse Questions', icon: 'chatbubbles', route: '/(tabs)' },
  FLEX_MEAL: { label: 'Open Flex Meal', icon: 'restaurant', route: '/flex-meal' },
};

function resolveBadgeIcon(iconName) {
  return ICON_MAP[iconName] || 'trophy';
}

function resolveTier(tier) {
  return TIER_STYLES[String(tier || 'BRONZE').toUpperCase()] || TIER_STYLES.BRONZE;
}

function formatEarnedDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function formatCategory(cat) {
  if (!cat) return 'MILESTONE';
  return String(cat).replace(/_/g, ' ');
}

function getProgressCaption(badge) {
  if (badge.unlocked) {
    const dt = formatEarnedDate(badge.earnedAt);
    return dt ? `Unlocked ${dt}` : 'Unlocked';
  }
  if (badge.progressPrivate) {
    return 'Locked';
  }
  if (badge.targetValue && badge.targetValue > 0) {
    const cur = badge.currentValue ?? 0;
    const unit = badge.unit ? ` ${badge.unit}` : '';
    return `${cur} / ${badge.targetValue}${unit}`;
  }
  return 'Special milestone';
}

export function BadgesLinkCard({ summary = null, badges = [], onPress, subtitle }) {
  const total = typeof summary?.total === 'number' ? summary.total : badges.length;
  const unlocked =
    typeof summary?.unlocked === 'number'
      ? summary.unlocked
      : badges.filter((b) => b.unlocked).length;
  const countLabel = total > 0 ? `${unlocked} / ${total} unlocked` : 'View all badges';
  const helperText = subtitle || (total > 0 ? 'Tap to view unlocked & locked badges' : 'See what you can unlock automatically');

  return (
    <TouchableOpacity style={styles.linkCard} onPress={onPress} activeOpacity={0.82}>
      <View style={styles.linkIconWrap}>
        <Ionicons name="ribbon" size={20} color={COLORS.accent} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <View style={styles.linkTitleRow}>
          <Text style={styles.linkTitle}>Badges</Text>
          <View style={styles.linkCountPill}>
            <Text style={styles.linkCountText}>{countLabel}</Text>
          </View>
        </View>
        <Text style={styles.linkSub}>{helperText}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.accent} />
    </TouchableOpacity>
  );
}

export default function BadgesSection({
  badges = [],
  summary = null,
  isOwnProfile = false,
  ownerName = '',
  title = 'Badges',
}) {
  const [filter, setFilter] = useState('ALL'); // ALL | UNLOCKED | LOCKED
  const [selected, setSelected] = useState(null);

  const computedSummary = useMemo(() => {
    if (summary && typeof summary.total === 'number') return summary;
    const total = badges.length;
    const unlocked = badges.filter((b) => b.unlocked).length;
    const locked = total - unlocked;
    const percent = total === 0 ? 0 : Math.round((unlocked / total) * 100);
    return { total, unlocked, locked, percent };
  }, [badges, summary]);

  const filteredBadges = useMemo(() => {
    if (filter === 'UNLOCKED') return badges.filter((b) => b.unlocked);
    if (filter === 'LOCKED') return badges.filter((b) => !b.unlocked);
    return badges;
  }, [badges, filter]);

  if (!badges || badges.length === 0) {
    return null;
  }

  const subtitle = isOwnProfile
    ? 'Tap any badge to see how to unlock it • Automatically unlocked forever'
    : `Tap any badge to see what ${ownerName ? ownerName.split(' ')[0] : 'members'} can do to unlock it`;

  const selectedTier = selected ? resolveTier(selected.tier) : TIER_STYLES.BRONZE;
  const selectedAction = selected?.actionKey ? ACTION_ROUTES[selected.actionKey] : null;

  return (
    <View style={styles.section}>
      <SectionHeader title={title} subtitle={subtitle} />

      {/* Summary Bar */}
      <Card alt style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={styles.summaryLeft}>
            <View style={styles.summaryIcon}>
              <Ionicons name="ribbon" size={18} color={COLORS.accent} />
            </View>
            <View>
              <Text style={styles.summaryCount}>
                {computedSummary.unlocked} <Text style={styles.summaryTotal}>/ {computedSummary.total} Unlocked</Text>
              </Text>
              <Text style={styles.summarySub}>
                {computedSummary.locked === 0
                  ? 'Every badge unlocked! Incredible dedication.'
                  : `${computedSummary.locked} more waiting to unlock automatically`}
              </Text>
            </View>
          </View>
          <View style={styles.percentPill}>
            <Text style={styles.percentPillText}>{computedSummary.percent}%</Text>
          </View>
        </View>
        <ProgressBar percent={computedSummary.percent} height={7} color={COLORS.accent} style={{ marginTop: 12 }} />

        {/* Filter Chips */}
        <View style={styles.filterRow}>
          {[
            { key: 'ALL', label: `All (${computedSummary.total})` },
            { key: 'UNLOCKED', label: `Unlocked (${computedSummary.unlocked})` },
            { key: 'LOCKED', label: `Locked (${computedSummary.locked})` },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(tab.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Card>

      {/* Badge Grid */}
      {filteredBadges.length === 0 ? (
        <Card style={styles.emptyFilterCard}>
          <Ionicons
            name={filter === 'UNLOCKED' ? 'lock-closed-outline' : 'checkmark-done-circle-outline'}
            size={26}
            color={COLORS.textMuted}
          />
          <Text style={styles.emptyFilterTitle}>
            {filter === 'UNLOCKED'
              ? isOwnProfile
                ? 'No unlocked badges yet'
                : 'No badges unlocked yet'
              : 'All badges unlocked!'}
          </Text>
          <Text style={styles.emptyFilterSub}>
            {filter === 'UNLOCKED'
              ? 'Switch to All or Locked to see how to earn your first badge.'
              : 'Every available badge has already been earned.'}
          </Text>
        </Card>
      ) : (
        <View style={styles.grid}>
          {filteredBadges.map((badge) => {
            const unlocked = Boolean(badge.unlocked);
            const tier = resolveTier(badge.tier);
            const iconName = resolveBadgeIcon(badge.icon);
            const pct = typeof badge.progressPercent === 'number' ? badge.progressPercent : unlocked ? 100 : 0;

            return (
              <TouchableOpacity
                key={badge.code}
                activeOpacity={0.82}
                onPress={() => setSelected(badge)}
                style={[
                  styles.badgeCard,
                  unlocked
                    ? { borderColor: tier.border, backgroundColor: COLORS.cardAlt }
                    : styles.badgeCardLocked,
                ]}
              >
                {/* Top Row: Status Icon + Tier Tag */}
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.tierPill,
                      unlocked
                        ? { backgroundColor: tier.bg, borderColor: tier.border }
                        : styles.tierPillLocked,
                    ]}
                  >
                    <Text
                      style={[
                        styles.tierPillText,
                        { color: unlocked ? tier.color : COLORS.textMuted },
                      ]}
                    >
                      {tier.label}
                    </Text>
                  </View>
                  {unlocked ? (
                    <Ionicons name="checkmark-circle" size={16} color={tier.color} />
                  ) : (
                    <Ionicons name="lock-closed" size={14} color={COLORS.textMuted} />
                  )}
                </View>

                {/* Center Medal Emblem (LeetCode-style) */}
                <View style={styles.emblemWrap}>
                  <View
                    style={[
                      styles.emblemOuter,
                      unlocked
                        ? { borderColor: tier.border, backgroundColor: tier.bg }
                        : styles.emblemOuterLocked,
                    ]}
                  >
                    <View
                      style={[
                        styles.emblemInner,
                        unlocked
                          ? { backgroundColor: tier.color + '26', borderColor: tier.color }
                          : styles.emblemInnerLocked,
                      ]}
                    >
                      <Ionicons
                        name={iconName}
                        size={24}
                        color={unlocked ? tier.color : '#4F5B51'}
                      />
                    </View>
                  </View>
                  {!unlocked ? (
                    <View style={styles.lockOverlay}>
                      <Ionicons name="lock-closed" size={11} color={COLORS.textSecondary} />
                    </View>
                  ) : null}
                </View>

                {/* Badge Name & How-to Hint */}
                <Text
                  style={[styles.badgeName, !unlocked && styles.badgeNameLocked]}
                  numberOfLines={1}
                >
                  {badge.name}
                </Text>
                <Text style={styles.badgeHint} numberOfLines={2}>
                  {unlocked ? badge.description : badge.requirement || badge.description}
                </Text>

                {/* Progress Bar / Earned Footer */}
                <View style={styles.cardFooter}>
                  {!unlocked && !badge.progressPrivate && badge.targetValue ? (
                    <ProgressBar
                      percent={pct}
                      height={5}
                      color={tier.color}
                      style={{ marginBottom: 5 }}
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.footerCaption,
                      unlocked && { color: tier.color, fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                  >
                    {getProgressCaption(badge)}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Badge Detail Modal */}
      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSelected(null)}>
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            {selected ? (
              <>
                <TouchableOpacity
                  style={styles.modalClose}
                  onPress={() => setSelected(null)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>

                {/* Large Emblem */}
                <View style={styles.modalEmblemWrap}>
                  <View
                    style={[
                      styles.modalEmblemOuter,
                      selected.unlocked
                        ? { borderColor: selectedTier.border, backgroundColor: selectedTier.bg }
                        : styles.emblemOuterLocked,
                    ]}
                  >
                    <View
                      style={[
                        styles.modalEmblemInner,
                        selected.unlocked
                          ? { backgroundColor: selectedTier.color + '2A', borderColor: selectedTier.color }
                          : styles.emblemInnerLocked,
                      ]}
                    >
                      <Ionicons
                        name={resolveBadgeIcon(selected.icon)}
                        size={42}
                        color={selected.unlocked ? selectedTier.color : '#4F5B51'}
                      />
                    </View>
                  </View>
                  {!selected.unlocked ? (
                    <View style={styles.modalLockOverlay}>
                      <Ionicons name="lock-closed" size={16} color={COLORS.text} />
                    </View>
                  ) : null}
                </View>

                {/* Pills */}
                <View style={styles.modalPills}>
                  <View
                    style={[
                      styles.statusPill,
                      selected.unlocked
                        ? { backgroundColor: 'rgba(74, 222, 128, 0.14)', borderColor: 'rgba(74, 222, 128, 0.45)' }
                        : { backgroundColor: COLORS.secondaryBg, borderColor: COLORS.borderLight },
                    ]}
                  >
                    <Ionicons
                      name={selected.unlocked ? 'checkmark-circle' : 'lock-closed'}
                      size={12}
                      color={selected.unlocked ? COLORS.success : COLORS.textSecondary}
                    />
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: selected.unlocked ? COLORS.success : COLORS.textSecondary },
                      ]}
                    >
                      {selected.unlocked ? 'UNLOCKED' : 'LOCKED'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: selectedTier.bg, borderColor: selectedTier.border },
                    ]}
                  >
                    <Text style={[styles.statusPillText, { color: selectedTier.color }]}>
                      {selectedTier.label.toUpperCase()}
                    </Text>
                  </View>
                  <View style={[styles.statusPill, { backgroundColor: COLORS.secondaryBg, borderColor: COLORS.borderLight }]}>
                    <Text style={[styles.statusPillText, { color: COLORS.textSecondary }]}>
                      {formatCategory(selected.category)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.modalTitle}>{selected.name}</Text>
                <Text style={styles.modalDesc}>{selected.description}</Text>

                {/* How to Unlock Box */}
                <View style={styles.reqBox}>
                  <View style={styles.reqHeader}>
                    <Ionicons
                      name={selected.unlocked ? 'shield-checkmark' : 'flag-outline'}
                      size={15}
                      color={selected.unlocked ? COLORS.success : COLORS.accent}
                    />
                    <Text style={styles.reqHeaderText}>
                      {selected.unlocked ? 'Achievement Completed' : 'How to Unlock'}
                    </Text>
                  </View>
                  <Text style={styles.reqText}>
                    {selected.requirement || selected.description}
                  </Text>
                  {selected.unlocked ? (
                    <Text style={styles.reqMeta}>
                      {formatEarnedDate(selected.earnedAt)
                        ? `Unlocked on ${formatEarnedDate(selected.earnedAt)} • Permanent badge`
                        : 'Permanent badge — never lost'}
                    </Text>
                  ) : selected.progressPrivate ? (
                    <Text style={styles.reqMeta}>
                      This member keeps their detailed progress private.
                    </Text>
                  ) : selected.targetValue ? (
                    <View style={{ marginTop: 10 }}>
                      <View style={styles.reqProgressLabels}>
                        <Text style={styles.reqProgressText}>
                          {selected.currentValue ?? 0} / {selected.targetValue} {selected.unit || ''}
                        </Text>
                        <Text style={[styles.reqProgressPct, { color: selectedTier.color }]}>
                          {selected.progressPercent ?? 0}%
                        </Text>
                      </View>
                      <ProgressBar
                        percent={selected.progressPercent ?? 0}
                        height={8}
                        color={selectedTier.color}
                      />
                      <Text style={styles.autoUnlockNote}>
                        Unlocks automatically as soon as you reach the target.
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.autoUnlockNote}>
                      Unlocks automatically the moment you hit this milestone.
                    </Text>
                  )}
                </View>

                {/* Action Button */}
                {isOwnProfile && !selected.unlocked && selectedAction ? (
                  <Button
                    title={selectedAction.label}
                    icon={selectedAction.icon}
                    onPress={() => {
                      const dest = selectedAction.route;
                      setSelected(null);
                      router.push(dest);
                    }}
                    style={{ width: '100%', marginTop: 14 }}
                  />
                ) : (
                  <Button
                    title="Close"
                    variant="secondary"
                    onPress={() => setSelected(null)}
                    style={{ width: '100%', marginTop: 14 }}
                  />
                )}
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  summaryCard: {
    padding: 14,
    marginBottom: SPACING.md,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCount: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  summaryTotal: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  summarySub: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    marginTop: 1,
  },
  percentPill: {
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  percentPillText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '900',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.secondaryBg,
  },
  filterChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterChipText: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: COLORS.accentText,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  badgeCard: {
    width: '48.4%',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 12,
    minHeight: 178,
    justifyContent: 'space-between',
  },
  badgeCardLocked: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.border,
    opacity: 0.92,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tierPill: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  tierPillLocked: {
    backgroundColor: COLORS.secondaryBg,
    borderColor: COLORS.borderLight,
  },
  tierPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  emblemWrap: {
    alignSelf: 'center',
    marginVertical: 10,
    position: 'relative',
  },
  emblemOuter: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemOuterLocked: {
    borderColor: COLORS.borderLight,
    backgroundColor: '#0A100B',
  },
  emblemInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemInnerLocked: {
    backgroundColor: '#121913',
    borderColor: '#253127',
  },
  lockOverlay: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1.5,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeName: {
    color: COLORS.text,
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  badgeNameLocked: {
    color: COLORS.textSecondary,
  },
  badgeHint: {
    color: COLORS.textMuted,
    fontSize: 10.5,
    lineHeight: 14,
    textAlign: 'center',
    marginTop: 3,
    minHeight: 28,
  },
  cardFooter: {
    marginTop: 8,
  },
  footerCaption: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyFilterCard: {
    alignItems: 'center',
    paddingVertical: 26,
    gap: 6,
  },
  emptyFilterTitle: {
    color: COLORS.text,
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 4,
  },
  emptyFilterSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    maxWidth: 260,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.cardAlt,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: 20,
    alignItems: 'center',
    position: 'relative',
  },
  modalClose: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalEmblemWrap: {
    marginTop: 8,
    marginBottom: 14,
    position: 'relative',
  },
  modalEmblemOuter: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalEmblemInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLockOverlay: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 2,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  modalDesc: {
    color: COLORS.textSecondary,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 4,
  },
  reqBox: {
    width: '100%',
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.md,
    padding: 13,
    marginTop: 14,
  },
  reqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  reqHeaderText: {
    color: COLORS.text,
    fontSize: 12.5,
    fontWeight: '800',
  },
  reqText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  reqMeta: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    marginTop: 8,
  },
  reqProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  reqProgressText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  reqProgressPct: {
    fontSize: 12,
    fontWeight: '800',
  },
  autoUnlockNote: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 8,
  },
  linkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardAlt,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 14,
    marginBottom: SPACING.md,
  },
  linkIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkTitle: {
    color: COLORS.text,
    fontSize: 15.5,
    fontWeight: '800',
  },
  linkCountPill: {
    backgroundColor: COLORS.accentMuted,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  linkCountText: {
    color: COLORS.accent,
    fontSize: 10.5,
    fontWeight: '800',
  },
  linkSub: {
    color: COLORS.textMuted,
    fontSize: 11.5,
    marginTop: 3,
  },
});
