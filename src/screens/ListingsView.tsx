import { useState } from 'react';
import { Image, ImageBackground, ImageSourcePropType, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { api, errorMessage } from '../api/client';
import { Text } from '../components/AppText';
import Chip from '../components/Chip';
import FormBanner from '../components/FormBanner';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import ScreenScroll from '../components/ScreenScroll';
import SegmentedTabs from '../components/SegmentedTabs';
import StateView from '../components/StateView';
import { images } from '../data/images';
import { useApi } from '../hooks/useApi';
import { useI18n } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { brand } from '../theme/brand';
import { useTheme } from '../theme/ThemeContext';
import { radius, spacing } from '../theme/metrics';
import { fonts, type } from '../theme/typography';
import type { IoniconName } from '../types/Service';
import { formatMoney } from '../utils/format';

const brandGold = brand.gold;

export type ListingKind = 'market' | 'lost' | 'found';

export type Listing = {
  id: string;
  kind: ListingKind;
  title: string;
  description: string | null;
  category: string | null;
  price: number | null;
  place: string | null;
  eventDate: string | null;
  photo: string | null;
  status: 'active' | 'closed';
  createdAt: string;
  ownerId: string;
  ownerName: string | null;
  mine: boolean;
};

type Category = { key: string; label: TranslationKey; icon: IoniconName; image: ImageSourcePropType };

/** Категории маркетплейса: ключ хранится в базе, подпись переводится, фото — иллюстрация категории */
const MARKET_CATEGORIES: Category[] = [
  { key: 'books', label: 'mpCatBooks', icon: 'book-outline', image: images.mpBooks },
  { key: 'electronics', label: 'mpCatElectronics', icon: 'laptop-outline', image: images.mpElectronics },
  { key: 'study', label: 'mpCatStudy', icon: 'pencil-outline', image: images.mpStudy },
  { key: 'clothes', label: 'mpCatClothes', icon: 'shirt-outline', image: images.mpClothes },
  { key: 'sport', label: 'mpCatSport', icon: 'barbell-outline', image: images.mpSport },
  { key: 'dorm', label: 'mpCatDorm', icon: 'bed-outline', image: images.mpDorm },
  { key: 'other', label: 'mpCatOther', icon: 'grid-outline', image: images.mpOther },
];

/** Категории бюро находок */
const LF_CATEGORIES: Category[] = [
  { key: 'bag', label: 'lfCatBag', icon: 'bag-handle-outline', image: images.lfBag },
  { key: 'keys', label: 'lfCatKeys', icon: 'key-outline', image: images.lfKeys },
  { key: 'phone', label: 'lfCatPhone', icon: 'phone-portrait-outline', image: images.lfPhone },
  { key: 'wallet', label: 'lfCatWallet', icon: 'wallet-outline', image: images.lfWallet },
  { key: 'headphones', label: 'lfCatHeadphones', icon: 'headset-outline', image: images.lfHeadphones },
  { key: 'documents', label: 'lfCatDocuments', icon: 'document-text-outline', image: images.lfDocuments },
  { key: 'other', label: 'mpCatOther', icon: 'grid-outline', image: images.mpOther },
];

const categoriesFor = (kind: ListingKind) => (kind === 'market' ? MARKET_CATEGORIES : LF_CATEGORIES);
const categoryOf = (item: Listing) => categoriesFor(item.kind).find((c) => c.key === item.category) ?? null;

type Props = {
  /** 'market' — маркетплейс; 'lostfound' — бюро находок с вкладками «Потеряно / Найдено» */
  mode: 'market' | 'lostfound';
  onBack: () => void;
  onWrite: (userId: string, name: string) => void;
};

/**
 * Объявления студентов: маркетплейс (учебники, техника, канцелярия) и Lost & Found.
 * Данные — только то, что разместили сами студенты; написать автору можно во встроенном чате.
 */
export default function ListingsView({ mode, onBack, onWrite }: Props) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const focused = useIsFocused();
  const [lfKind, setLfKind] = useState<'lost' | 'found'>('lost');
  const kind: ListingKind = mode === 'market' ? 'market' : lfKind;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const q = query.trim();
  const list = useApi<{ listings: Listing[] }>(focused ? `/api/listings?kind=${kind}${q ? `&q=${encodeURIComponent(q)}` : ''}` : null);
  const listings = (list.data?.listings ?? []).filter((l) => !category || l.category === category);
  const heading = isDark ? colors.text : colors.primary;
  const { width } = useWindowDimensions();
  // Ширина карточки товара: две колонки внутри кремовой панели
  const tileWidth = Math.floor((Math.min(width, 760) - 40 - spacing.md) / 2);

  const run = async (action: () => Promise<unknown>, done?: string) => {
    setError(null);
    setNotice(null);
    try {
      await action();
      if (done) setNotice(done);
      await list.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <ScreenScroll title={mode === 'market' ? t('mpTitle') : t('lfTitle')} subtitle={mode === 'market' ? t('mpSubtitle') : t('lfSubtitle')} onBack={onBack}>
      {mode === 'lostfound' ? (
        <SegmentedTabs<'lost' | 'found'>
          options={[
            { value: 'lost', label: t('lfLost') },
            { value: 'found', label: t('lfFound') },
          ]}
          value={lfKind}
          onChange={(value) => {
            setLfKind(value);
            setCategory(null);
          }}
        />
      ) : null}

      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={19} color={heading} />
        <TextInput value={query} onChangeText={setQuery} placeholder={t('lsSearch')} placeholderTextColor={colors.textMuted} accessibilityLabel={t('lsSearch')} style={[styles.searchInput, { color: colors.text }]} />
      </View>

      <Text style={[type.heading, { color: heading }]}>{t('lsCategories')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
        {categoriesFor(kind).map((c) => {
          const active = category === c.key;
          return (
            <Pressable
              key={c.key}
              onPress={() => setCategory(active ? null : c.key)}
              accessibilityRole="button"
              accessibilityLabel={t(c.label)}
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.category, { borderColor: active ? colors.gold : colors.border }, active && styles.categoryActive, pressed && styles.pressed]}
            >
              <ImageBackground source={c.image} style={styles.categoryPhoto} resizeMode="cover" accessibilityIgnoresInvertColors>
                <View style={styles.categoryShade}>
                  <Ionicons name={active ? 'checkmark-circle' : c.icon} size={18} color={active ? brandGold : '#FFFFFF'} />
                  <Text style={styles.categoryText} numberOfLines={1}>
                    {t(c.label)}
                  </Text>
                </View>
              </ImageBackground>
            </Pressable>
          );
        })}
      </ScrollView>

      <PrimaryButton title={creating ? t('lsCancelCreate') : mode === 'market' ? t('mpCreate') : t('lfCreate')} icon={creating ? 'close' : 'add-circle-outline'} variant={creating ? 'glass' : undefined} onPress={() => setCreating((v) => !v)} />
      {creating ? (
        <CreateForm
          kind={kind}
          onCreated={() => {
            setCreating(false);
            setNotice(t('lsCreated'));
            void list.reload();
          }}
        />
      ) : null}

      {notice ? <FormBanner kind="success" text={notice} /> : null}
      {error ? <FormBanner text={error} /> : null}

      <StateView
        loading={list.loading}
        error={list.error}
        hasData={list.data !== null}
        empty={listings.length === 0}
        emptyIcon={mode === 'market' ? 'storefront-outline' : 'search-outline'}
        emptyTitle={t('lsEmptyTitle')}
        emptyText={t('lsEmptyText')}
        onRetry={() => void list.reload()}
      >
        {mode === 'market' && listings.length > 0 ? <Text style={[type.heading, { color: heading }]}>{t('mpOffers')}</Text> : null}
        <View style={mode === 'market' ? styles.grid : styles.listCol}>
        {listings.map((item) => mode === 'market' ? (
          <ProductTile
            key={item.id}
            item={item}
            width={tileWidth}
            onWrite={() => item.ownerName && onWrite(item.ownerId, item.ownerName)}
            onToggle={() => void run(() => api('PATCH', `/api/listings/${item.id}`, { status: item.status === 'active' ? 'closed' : 'active' }))}
            onDelete={() => void run(() => api('DELETE', `/api/listings/${item.id}`), t('lsDeleted'))}
            onReport={() => void run(() => api('POST', `/api/listings/${item.id}/report`), t('lsReported'))}
          />
        ) : (
          <ListingCard
            key={item.id}
            item={item}
            onWrite={() => item.ownerName && onWrite(item.ownerId, item.ownerName)}
            onToggle={() => void run(() => api('PATCH', `/api/listings/${item.id}`, { status: item.status === 'active' ? 'closed' : 'active' }))}
            onDelete={() => void run(() => api('DELETE', `/api/listings/${item.id}`), t('lsDeleted'))}
            onReport={() => void run(() => api('POST', `/api/listings/${item.id}/report`), t('lsReported'))}
          />
        ))}
        </View>
      </StateView>
      <Text style={[type.caption, { color: colors.textMuted }]}>{t('lsSafety')}</Text>
    </ScreenScroll>
  );
}

/** Карточка товара маркетплейса: большое фото, название, цена, действия */
function ProductTile({ item, width, onWrite, onToggle, onDelete, onReport }: { item: Listing; width: number; onWrite: () => void; onToggle: () => void; onDelete: () => void; onReport: () => void }) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const category = categoryOf(item);
  return (
    <View style={[styles.tile, { width, backgroundColor: colors.surface, borderColor: colors.border, shadowColor: colors.shadow }, item.status === 'closed' && styles.closed]}>
      {item.photo ? (
        <Image source={{ uri: item.photo }} style={styles.tilePhoto} accessibilityIgnoresInvertColors />
      ) : (
        <CategoryPhoto category={category} style={styles.tilePhoto} />
      )}
      <View style={styles.tileBody}>
        <Text style={[styles.tileTitle, { color: colors.text }]} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={[styles.price, { color: isDark ? colors.gold : colors.primary }]}>{formatMoney(item.price ?? 0, t('currency'))}</Text>
        <Text style={[type.caption, { color: colors.textMuted }]} numberOfLines={1}>
          {item.mine ? t('lsMine') : item.ownerName}
          {item.status === 'closed' ? ` · ${t('lsClosed')}` : ''}
        </Text>
        <View style={styles.tileActions}>
          {item.mine ? (
            <>
              <Pressable onPress={onToggle} hitSlop={6} accessibilityRole="button" accessibilityLabel={item.status === 'active' ? t('lsClose') : t('lsReopen')} style={[styles.iconBtn, { borderColor: colors.border }]}>
                <Ionicons name={item.status === 'active' ? 'checkmark-done-outline' : 'refresh-outline'} size={17} color={colors.text} />
              </Pressable>
              <Pressable onPress={onDelete} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('delete')} style={[styles.iconBtn, { borderColor: colors.border }]}>
                <Ionicons name="trash-outline" size={17} color={colors.danger} />
              </Pressable>
            </>
          ) : (
            <>
              <Pressable onPress={onWrite} accessibilityRole="button" accessibilityLabel={t('lsWrite')} style={[styles.writeBtn, { backgroundColor: colors.primary }]}>
                <Ionicons name="chatbubble-ellipses-outline" size={15} color={colors.onPrimary} />
                <Text style={[styles.writeText, { color: colors.onPrimary }]}>{t('lsWrite')}</Text>
              </Pressable>
              <Pressable onPress={onReport} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('lsReport')} style={[styles.iconBtn, { borderColor: colors.border }]}>
                <Ionicons name="flag-outline" size={16} color={colors.textMuted} />
              </Pressable>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

function ListingCard({ item, onWrite, onToggle, onDelete, onReport }: { item: Listing; onWrite: () => void; onToggle: () => void; onDelete: () => void; onReport: () => void }) {
  const { colors, isDark } = useTheme();
  const { t } = useI18n();
  const statusText = item.kind === 'market' ? null : item.kind === 'lost' ? t('lfLostBadge') : t('lfFoundBadge');
  const category = categoryOf(item);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, item.status === 'closed' && styles.closed]}>
      <View style={styles.cardRow}>
        {item.photo ? (
          <Image source={{ uri: item.photo }} style={styles.photo} accessibilityIgnoresInvertColors />
        ) : (
          <CategoryPhoto category={category} style={styles.photo} />
        )}
        <View style={styles.flex}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {item.title}
          </Text>
          {item.price !== null ? <Text style={[styles.price, { color: isDark ? colors.gold : colors.primary }]}>{formatMoney(item.price, t('currency'))}</Text> : null}
          {statusText ? (
            <View style={[styles.badge, { backgroundColor: item.kind === 'lost' ? colors.dangerSoft : colors.successSoft }]}>
              <Text style={[styles.badgeText, { color: item.kind === 'lost' ? colors.danger : colors.success }]}>{statusText}</Text>
            </View>
          ) : null}
          <Text style={[type.caption, { color: colors.textSecondary }]} numberOfLines={1}>
            {[item.eventDate?.split('-').reverse().join('.'), item.place, category ? t(category.label) : item.category].filter(Boolean).join(' · ')}
          </Text>
          <Text style={[type.caption, { color: colors.textMuted }]} numberOfLines={1}>
            {item.mine ? t('lsMine') : item.ownerName}
            {item.status === 'closed' ? ` · ${t('lsClosed')}` : ''}
          </Text>
        </View>
      </View>
      {item.description ? <Text style={[type.body, { color: colors.textSecondary }]}>{item.description}</Text> : null}
      <View style={styles.actions}>
        {item.mine ? (
          <>
            <Chip label={item.status === 'active' ? t('lsClose') : t('lsReopen')} icon={item.status === 'active' ? 'checkmark-done-outline' : 'refresh-outline'} onPress={onToggle} />
            <Chip label={t('delete')} icon="trash-outline" onPress={onDelete} />
          </>
        ) : (
          <>
            <Chip label={t('lsWrite')} icon="chatbubble-ellipses-outline" selected onPress={onWrite} />
            <Chip label={t('lsReport')} icon="flag-outline" onPress={onReport} />
          </>
        )}
      </View>
    </View>
  );
}

/** Фото объявления, если автор своё не добавил: иллюстрация категории с пометкой, что это не снимок самой вещи */
function CategoryPhoto({ category, style }: { category: Category | null; style: object }) {
  const { t } = useI18n();
  return (
    <ImageBackground source={(category ?? MARKET_CATEGORIES[MARKET_CATEGORIES.length - 1]).image} style={[style, styles.categoryPhotoBox]} resizeMode="cover" accessibilityIgnoresInvertColors>
      <View style={styles.illustration}>
        <Ionicons name="image-outline" size={11} color="#FFFFFF" />
        <Text style={styles.illustrationText}>{t('lsCategoryPhoto')}</Text>
      </View>
    </ImageBackground>
  );
}

function CreateForm({ kind, onCreated }: { kind: ListingKind; onCreated: () => void }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('other');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.4, base64: true });
      const asset = result.canceled ? null : result.assets[0];
      if (asset?.base64) setPhoto(`data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    // Дата в форме — ДД.ММ.ГГГГ, на сервер уходит ГГГГ-ММ-ДД
    const m = date.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    const eventDate = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
    try {
      await api('POST', '/api/listings', {
        kind,
        title,
        description,
        category,
        price: kind === 'market' ? Number(price.replace(/\s/g, '')) : undefined,
        place: kind === 'market' ? undefined : place,
        eventDate: kind === 'market' ? undefined : eventDate,
        photo,
      });
      onCreated();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.form, { backgroundColor: colors.surface, borderColor: colors.gold }]}>
      <FormField label={t('lsTitleLabel')} value={title} onChangeText={setTitle} placeholder={kind === 'market' ? t('mpTitlePlaceholder') : t('lfTitlePlaceholder')} />
      <FormField label={t('lsDescription')} value={description} onChangeText={setDescription} multiline />
      {kind === 'market' ? (
        <>
          <FormField label={t('mpPrice')} value={price} onChangeText={setPrice} keyboardType="number-pad" placeholder="5000" />
        </>
      ) : (
        <>
          <FormField label={t('lfPlace')} value={place} onChangeText={setPlace} placeholder={t('lfPlacePlaceholder')} />
          <FormField label={t('lfDate')} value={date} onChangeText={setDate} placeholder="25.11.2026" keyboardType="numbers-and-punctuation" />
        </>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {categoriesFor(kind).map((c) => (
          <Chip key={c.key} label={t(c.label)} icon={c.icon} selected={category === c.key} onPress={() => setCategory(c.key)} />
        ))}
      </ScrollView>
      <View style={styles.photoRow}>
        {photo ? <Image source={{ uri: photo }} style={styles.preview} /> : null}
        <PrimaryButton title={photo ? t('lsPhotoChange') : t('lsPhotoAdd')} icon="image-outline" variant="glass" compact onPress={() => void pick()} />
      </View>
      {kind !== 'market' ? <Text style={[type.caption, { color: colors.textMuted }]}>{t('lfPrivacy')}</Text> : null}
      {error ? <FormBanner text={error} /> : null}
      <PrimaryButton title={t('lsPublish')} arrow loading={busy} onPress={() => void submit()} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    paddingVertical: spacing.sm,
  },
  categories: {
    gap: spacing.sm,
  },
  category: {
    width: 118,
    height: 92,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  categoryActive: {
    borderWidth: 2.5,
  },
  categoryPhoto: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  // Затемнение снизу, чтобы подпись читалась на любом фото
  categoryShade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: 'rgba(7, 22, 38, 0.62)',
  },
  categoryText: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  categoryPhotoBox: {
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  illustration: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    margin: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(7, 22, 38, 0.6)',
  },
  illustrationText: {
    fontFamily: fonts.medium,
    fontSize: 9,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.8,
  },
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  closed: {
    opacity: 0.6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  listCol: {
    gap: spacing.sm,
  },
  tile: {
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  tilePhoto: {
    width: '100%',
    height: 130,
  },
  tileBody: {
    padding: spacing.sm,
    gap: 3,
  },
  tileTitle: {
    fontFamily: fonts.card,
    fontSize: 14,
    lineHeight: 19,
  },
  tileActions: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  writeBtn: {
    flex: 1,
    height: 34,
    borderRadius: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  writeText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  cardRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  photo: {
    width: 92,
    height: 92,
    borderRadius: radius.sm,
  },
  photoEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.card,
    fontSize: 16,
    lineHeight: 21,
  },
  price: {
    fontFamily: fonts.card,
    fontSize: 16,
    marginTop: 2,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    marginVertical: 3,
  },
  badgeText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  form: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  chips: {
    gap: spacing.sm,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  preview: {
    width: 64,
    height: 48,
    borderRadius: radius.sm,
  },
});
