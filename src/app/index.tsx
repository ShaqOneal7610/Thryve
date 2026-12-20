import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const activityLevels = [
  0, 1, 2, 3, 2, 1, 0,
  1, 2, 3, 4, 3, 2, 1,
  0, 1, 2, 3, 4, 3, 2,
  1, 2, 3, 4, 3, 2, 1,
  0, 1, 2, 3, 2, 1, 0,
  1, 2, 3, 4, 3, 2, 1,
  0, 1, 2, 3, 4, 3, 2,
  1, 2, 3, 4, 3, 2, 1,
];

const colors = [
  '#171D19',
  '#173D29',
  '#176B3A',
  '#239D50',
  '#43D477',
];

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>THRYVE</Text>
            <Text style={styles.subtitle}>YOUR WELLNESS, YOUR WAY.</Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>T</Text>
          </View>
        </View>

        <View style={styles.greeting}>
          <Text style={styles.date}>SATURDAY, DECEMBER 19</Text>
          <Text style={styles.title}>Good evening.</Text>
          <Text style={styles.description}>
            Small steps. Better days.
          </Text>
        </View>

        <View style={styles.scoreCard}>
          <Text style={styles.cardLabel}>YOUR WELLNESS JOURNEY</Text>
          <Text style={styles.score}>72<Text style={styles.scoreSmall}> / 100</Text></Text>
          <Text style={styles.scoreDescription}>
            Your consistency score this week
          </Text>
          <View style={styles.progressBackground}>
            <View style={styles.progressFill} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your activity</Text>
            <Text style={styles.sectionLink}>THIS YEAR</Text>
          </View>

          <View style={styles.graphCard}>
            <Text style={styles.graphSubtitle}>
              YOUR WELLNESS CONSISTENCY
            </Text>

            <View style={styles.graph}>
              {activityLevels.map((level, index) => (
                <View
                  key={index}
                  style={[
                    styles.graphCell,
                    { backgroundColor: colors[level] },
                  ]}
                />
              ))}
            </View>

            <View style={styles.legend}>
              <Text style={styles.legendText}>Less</Text>
              {colors.map((color, index) => (
                <View
                  key={index}
                  style={[styles.legendCell, { backgroundColor: color }]}
                />
              ))}
              <Text style={styles.legendText}>More</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Daily recommendations</Text>

          <View style={styles.recommendation}>
            <Text style={styles.recommendationIcon}>◉</Text>
            <View style={styles.recommendationContent}>
              <Text style={styles.recommendationTitle}>
                Take a mindful break
              </Text>
              <Text style={styles.recommendationDescription}>
                Take five minutes away from your screen.
              </Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </View>

          <View style={styles.recommendation}>
            <Text style={styles.recommendationIcon}>✳</Text>
            <View style={styles.recommendationContent}>
              <Text style={styles.recommendationTitle}>
                Get some fresh air
              </Text>
              <Text style={styles.recommendationDescription}>
                Spend a little time outside today.
              </Text>
            </View>
            <Text style={styles.arrow}>›</Text>
          </View>
        </View>

      </ScrollView>

      <View style={styles.navigation}>
        <Text style={styles.navActive}>⌂  Home</Text>
        <Text style={styles.navItem}>◈  Discover</Text>
        <Text style={styles.navItem}>▦  Tracker</Text>
        <Text style={styles.navItem}>◎  Profile</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090D0B',
    paddingHorizontal: 22,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  logo: {
    color: '#48D17B',
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: 3,
  },
  subtitle: {
    color: '#718078',
    fontSize: 9,
    letterSpacing: 2,
    marginTop: 4,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#173D29',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#48D17B',
    fontSize: 18,
    fontWeight: 'bold',
  },
  greeting: {
    marginTop: 38,
    marginBottom: 22,
  },
  date: {
    color: '#48D17B',
    fontSize: 10,
    letterSpacing: 2,
  },
  title: {
    color: '#F0F5F1',
    fontSize: 32,
    fontWeight: '700',
    marginTop: 10,
  },
  description: {
    color: '#84928A',
    fontSize: 15,
    marginTop: 6,
  },
  scoreCard: {
    backgroundColor: '#111A14',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#203B29',
  },
  cardLabel: {
    color: '#91A397',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  score: {
    color: '#48D17B',
    fontSize: 43,
    fontWeight: '800',
    marginTop: 12,
  },
  scoreSmall: {
    color: '#718078',
    fontSize: 17,
    fontWeight: '400',
  },
  scoreDescription: {
    color: '#84928A',
    fontSize: 12,
    marginTop: 2,
  },
  progressBackground: {
    height: 6,
    backgroundColor: '#26342B',
    borderRadius: 5,
    marginTop: 18,
  },
  progressFill: {
    width: '72%',
    height: 6,
    backgroundColor: '#48D17B',
    borderRadius: 5,
  },
  section: {
    marginTop: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#F0F5F1',
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 14,
  },
  sectionLink: {
    color: '#48D17B',
    fontSize: 10,
    letterSpacing: 1,
  },
  graphCard: {
    backgroundColor: '#111A14',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#203B29',
  },
  graphSubtitle: {
    color: '#84928A',
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 16,
  },
  graph: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  graphCell: {
    width: '6%',
    aspectRatio: 1,
    borderRadius: 3,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 16,
  },
  legendCell: {
    width: 11,
    height: 11,
    borderRadius: 2,
  },
  legendText: {
    color: '#84928A',
    fontSize: 10,
    marginHorizontal: 4,
  },
  recommendation: {
    backgroundColor: '#111A14',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#203B29',
  },
  recommendationIcon: {
    color: '#48D17B',
    fontSize: 24,
    marginRight: 14,
  },
  recommendationContent: {
    flex: 1,
  },
  recommendationTitle: {
    color: '#F0F5F1',
    fontSize: 14,
    fontWeight: '600',
  },
  recommendationDescription: {
    color: '#84928A',
    fontSize: 11,
    marginTop: 5,
  },
  arrow: {
    color: '#48D17B',
    fontSize: 24,
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 17,
    borderTopWidth: 1,
    borderTopColor: '#203027',
  },
  navActive: {
    color: '#48D17B',
    fontSize: 11,
    fontWeight: '700',
  },
  navItem: {
    color: '#718078',
    fontSize: 11,
  },
});