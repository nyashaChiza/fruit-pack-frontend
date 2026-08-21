import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows } from '../../lib/theme';

export default function FruitDetail() {
  const {
    name,
    price,
    discount,
    description,
    supplier,
    imageUrl,
    supplierUrl
  } = useLocalSearchParams();

  const router = useRouter();

  const handleVisitSupplier = async () => {
    if (supplierUrl) {
      const supported = await Linking.canOpenURL(String(supplierUrl));
      if (supported) {
        await Linking.openURL(String(supplierUrl));
      } else {
        Alert.alert("Can't open the supplier URL");
      }
    }
  };

  const handleAddToCart = () => {
    // You may want to add this to a global cart store or backend here
    Alert.alert(`${name} added to cart!`);
  };

  return (
    <ScrollView style={styles.container}>
      <Image source={{ uri: String(imageUrl) }} style={styles.image} />
      <View style={styles.content}>
        <Text style={styles.title}>{name}</Text>
        <Text style={styles.price}>${Number(price).toFixed(2)}</Text>
        {discount && (
          <View style={styles.discountPill}>
            <Text style={styles.discountText}>{Number(discount) * 100}% OFF</Text>
          </View>
        )}
        <Text style={styles.description}>{description}</Text>

        <Text style={styles.label}>Supplier</Text>
        <Text style={styles.supplier}>{supplier}</Text>

        <TouchableOpacity style={styles.linkButton} activeOpacity={0.85} onPress={handleVisitSupplier}>
          <Ionicons name="globe-outline" size={18} color={colors.primaryDark} />
          <Text style={styles.linkButtonText}>Visit Supplier</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.cartButton} activeOpacity={0.85} onPress={handleAddToCart}>
          <Ionicons name="cart-outline" size={18} color="#fff" />
          <Text style={styles.cartButtonText}>Add to Cart</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.85}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  image: {
    width: '100%',
    height: 300,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    backgroundColor: colors.primaryFaint,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  price: {
    fontSize: 21,
    color: colors.primaryDark,
    fontWeight: '800',
    marginBottom: 8,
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
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 8,
  },
  supplier: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
    marginTop: 2,
    marginBottom: 20,
  },
  linkButton: {
    backgroundColor: colors.primarySoft,
    paddingVertical: 14,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  linkButtonText: {
    fontSize: 15,
    color: colors.primaryDark,
    fontWeight: '700',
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
    ...shadows.card,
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
    marginTop: 4,
  },
  backButtonText: {
    fontSize: 14,
    color: colors.inkMid,
    fontWeight: '600',
  },
});
