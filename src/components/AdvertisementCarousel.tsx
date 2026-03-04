import React, { useState, useEffect } from 'react';
import { View, Text, Image, StyleSheet, Dimensions, FlatList } from 'react-native';
import { Advertisement } from '../services/studentAdvertisementService';

interface AdvertisementCarouselProps {
  advertisements: Advertisement[];
}

const { width } = Dimensions.get('window');

export const AdvertisementCarousel: React.FC<AdvertisementCarouselProps> = ({ advertisements }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (advertisements.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % advertisements.length);
    }, 5000); // Change every 5 seconds

    return () => clearInterval(interval);
  }, [advertisements.length]);

  if (advertisements.length === 0) {
    return null;
  }

  const currentAd = advertisements[currentIndex];

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.adContainer,
          {
            backgroundColor: currentAd.gradient_colors?.[0] || '#8B4513',
          },
        ]}
      >
        {currentAd.image_url && (
          <Image
            source={{ uri: currentAd.image_url }}
            style={styles.adImage}
            resizeMode="cover"
          />
        )}

        <View
          style={[
            styles.adContent,
            {
              backgroundColor: currentAd.gradient_colors?.[0] || '#8B4513',
            },
          ]}
        >
          <Text style={[styles.adTitle, { color: currentAd.text_color }]}>
            {currentAd.title}
          </Text>

          {currentAd.description && (
            <Text style={[styles.adDescription, { color: currentAd.text_color }]}>
              {currentAd.description}
            </Text>
          )}

          {/* Dots indicator */}
          <View style={styles.dotsContainer}>
            {advertisements.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      index === currentIndex
                        ? currentAd.text_color
                        : `${currentAd.text_color}50`,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 16,
  },
  adContainer: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 180,
  },
  adImage: {
    width: '100%',
    height: 180,
    position: 'absolute',
  },
  adContent: {
    padding: 16,
    justifyContent: 'flex-end',
    minHeight: 180,
  },
  adTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  adDescription: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
    opacity: 0.9,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
