import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  FlatList,
  TextInput,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../lib/api';
import { getToken, logout } from '../../lib/auth';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Font from 'expo-font';
import BottomNav from '../../lib/BottomNav';
import { colors, radius, shadows } from '../../lib/theme';

const { width } = Dimensions.get('window');

const bannerImages = [
  require('../static/images/1.png'),
  require('../static/images/2.jpg'),
  require('../static/images/3.jpg'),
  require('../static/images/4.jpg'),
];

export default function Home() {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [fruits, setFruits] = useState([]);
  const [token, setToken] = useState<string | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function fetchToken() {
      try {
        const savedToken = await getToken();
        setToken(savedToken);
      } catch (err) {
        console.error('Error fetching token:', err);
      }
    }
    fetchToken();
  }, []);

  useEffect(() => {
    if (!token) return;

    const fetchCategories = async () => {
      try {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get('/categories/');
        setCategories(res.data);
      } catch (err: any) {
        console.error('Error fetching categories:', err.response?.data || err.message);
      }
    };

    fetchCategories();
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const fetchFruits = async () => {
      try {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get('/products/');
        setFruits(res.data);
      } catch (err: any) {
        console.error('Error fetching fruits:', err.response?.data || err.message);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchFruits();
  }, [token]);

  const filteredFruits = searchQuery.trim()
    ? fruits.filter((item: any) =>
        item.name?.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : fruits;

  useEffect(() => {
    Font.loadAsync({
      'MyFont': require('../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  const handleFruitPress = (item) => {
    router.push({
      pathname: 'screens/details/[id]',
      params: { id: item.id },
    });
  };

  const renderFruitItem = ({ item }) => (
    <TouchableOpacity
      style={styles.productCard}
      activeOpacity={0.8}
      onPress={() => handleFruitPress(item)}
    >
      {item.image ? (
        <Image source={{ uri: item.image }} style={styles.productImage} />
      ) : (
        <View style={[styles.productImage, styles.productImagePlaceholder]}>
          <Ionicons name="image-outline" size={24} color={colors.inkSoft} />
        </View>
      )}
      <View style={styles.productDetails}>
        <View style={styles.productTopRow}>
          <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryPillText}>{item.category_name}</Text>
          </View>
        </View>
        <Text style={styles.productPrice}>
          R{item.price?.toFixed(2)}
          <Text style={styles.productUnit}> /{item.unit}</Text>
        </Text>
        <Text style={styles.productDescription} numberOfLines={2}>{item.description}</Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={18}
        color={colors.inkSoft}
        style={styles.productChevron}
      />
    </TouchableOpacity>
  );

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
        <View style={styles.container}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Search + Banner + Categories + Popular Fruits */}
            <View style={styles.header}>
              <View style={styles.searchBox}>
                <Ionicons name="search" size={18} color={colors.inkSoft} style={styles.searchIcon} />
                <TextInput
                  placeholder="Search fruits..."
                  placeholderTextColor={colors.inkSoft}
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color={colors.inkSoft} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={styles.banner}
            >
              {bannerImages.map((img, index) => (
                <Image key={index} source={img} style={styles.bannerImage} />
              ))}
            </ScrollView>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Categories</Text>
              {categories.length === 0 ? (
                <Text style={styles.emptyHint}>No categories yet.</Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {categories.map((cat) => (
                    <View key={cat.id} style={styles.categoryCard}>
                      <Text style={styles.categoryIcon}>{cat.icon}</Text>
                      <Text style={styles.categoryText}>{cat.name}</Text>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {searchQuery.trim() ? `Results for "${searchQuery.trim()}"` : 'Popular Fruits'}
              </Text>
              {loadingProducts ? (
                <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 12 }} />
              ) : filteredFruits.length === 0 ? (
                <View style={styles.emptyFruits}>
                  <Ionicons name="leaf-outline" size={28} color={colors.inkSoft} />
                  <Text style={styles.emptyHint}>
                    {searchQuery.trim() ? 'No fruits match your search.' : 'No fruits available right now.'}
                  </Text>
                </View>
              ) : (
                <FlatList
                  data={filteredFruits}
                  renderItem={renderFruitItem}
                  keyExtractor={(item) => item.id.toString()}
                  scrollEnabled={false}
                  initialNumToRender={8}
                  windowSize={10}
                  maxToRenderPerBatch={8}
                />
              )}
            </View>
          </ScrollView>

          {/* Fixed Bottom Navigation */}
          <BottomNav variant="customer" active="home" />
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    ...shadows.card,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.ink,
    paddingVertical: 12,
  },
  banner: {
    marginBottom: 24,
  },
  bannerImage: {
    width: width - 32,
    height: 160,
    borderRadius: radius.lg,
    marginRight: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  categoryCard: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    marginRight: 10,
    ...shadows.card,
  },
  categoryIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  categoryText: {
    fontSize: 13,
    color: colors.inkMid,
    fontWeight: '600',
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 12,
    overflow: 'hidden',
    ...shadows.card,
  },
  productImage: {
    width: 92,
    height: 92,
    borderRadius: radius.md,
    margin: 10,
    backgroundColor: colors.primaryFaint,
  },
  productImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  productDetails: {
    flex: 1,
    paddingVertical: 12,
    paddingRight: 4,
    justifyContent: 'center',
  },
  productTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginRight: 8,
  },
  categoryPill: {
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  productPrice: {
    fontSize: 16,
    color: colors.primaryDark,
    fontWeight: '800',
    marginTop: 4,
  },
  productUnit: {
    fontSize: 13,
    color: colors.inkSoft,
    fontWeight: '500',
  },
  productDescription: {
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: 4,
    lineHeight: 18,
  },
  productChevron: {
    marginRight: 10,
  },
  emptyHint: {
    fontSize: 13,
    color: colors.inkSoft,
  },
  emptyFruits: {
    alignItems: 'center',
    paddingVertical: 28,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 8,
  },
});
