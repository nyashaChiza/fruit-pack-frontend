// screens/products/[id].tsx
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { getToken, logout } from '../../../lib/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../../lib/CartContext';
import * as Font from 'expo-font';
import BottomNav from '../../../lib/BottomNav';
import EmptyState from '../../../lib/EmptyState';
import { useToast } from '../../../lib/Toast';
import { colors, radius, shadows } from '../../../lib/theme';

export default function FruitDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { showToast } = useToast();

  const [product, setProduct] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const { addToCart } = useCart();

  useEffect(() => {
    const fetchToken = async () => {
      try {
        const savedToken = await getToken();
        setToken(savedToken);
      } catch (err) {
        console.error('Error fetching token:', err);
      }
    };
    fetchToken();
  }, []);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!token || !id) return;
      try {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get(`/products/${id}`);
        setProduct(res.data);
      } catch (err: any) {
        console.error(`Error fetching product with ID ${id}:`, err?.response?.data || err.message);
      } finally {
        setLoadingProduct(false);
      }
    };
    fetchProduct();
  }, [token, id]);

  useEffect(() => {
    Font.loadAsync({
      'MyFont': require('../../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image_name: product.image,
    });
    showToast(`${product.name} added to cart!`, 'success');
  };

  if (loadingProduct || !fontsLoaded) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.loadingContainer}>
        <EmptyState icon="alert-circle-outline" title="Product not found" message="This item may no longer be available." />
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 4 }}>
          <Text style={{ color: colors.primaryDark, fontWeight: 'bold' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {product.image ? (
            <Image source={{ uri: product.image }} style={styles.image} />
          ) : (
            <View style={[styles.image, { justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={{ color: colors.inkSoft }}>Image not available</Text>
            </View>
          )}

          <View style={styles.card}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{product.name}</Text>
              <View style={styles.categoryPill}>
                <Text style={styles.categoryPillText}>{product.category_name}</Text>
              </View>
            </View>
            <Text style={styles.price}>
              R{Number(product.price).toFixed(2)}
              <Text style={styles.priceUnit}> /{product.unit}</Text>
            </Text>
            {product.discount && (
              <View style={styles.discountPill}>
                <Text style={styles.discountText}>{Number(product.discount) * 100}% OFF</Text>
              </View>
            )}
            <Text style={styles.description}>{product.description}</Text>

            <TouchableOpacity style={styles.cartButton} activeOpacity={0.85} onPress={handleAddToCart}>
              <Ionicons name="cart-outline" size={18} color="#fff" />
              <Text style={styles.cartButtonText}>Add to Cart</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.backButton} activeOpacity={0.85} onPress={() => router.back()}>
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <BottomNav variant="customer" active={null} />
      </View>
    </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 24,
    paddingBottom: 120,
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  image: {
    width: '100%',
    height: 300,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryFaint,
  },
  card: {
    backgroundColor: colors.surface,
    marginTop: 16,
    padding: 20,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.card,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
    marginRight: 10,
  },
  categoryPill: {
    backgroundColor: colors.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  price: {
    fontSize: 22,
    color: colors.primaryDark,
    fontWeight: '800',
    marginBottom: 8,
  },
  priceUnit: {
    fontSize: 14,
    color: colors.inkSoft,
    fontWeight: '500',
  },
  discountPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.dangerSoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  discountText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
  description: {
    fontSize: 15,
    color: colors.inkMid,
    lineHeight: 22,
    marginBottom: 20,
  },
  cartButton: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cartButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '700',
  },
  backButton: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 13,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 15,
    color: colors.inkMid,
    fontWeight: '600',
  },
});
