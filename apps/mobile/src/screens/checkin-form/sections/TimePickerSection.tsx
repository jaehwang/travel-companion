import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useColorScheme } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

interface TimePickerSectionProps {
  checkedInAt: Date | null;
  onClose: () => void;
  onClear: () => void;
  onChangeDate: (date: Date) => void;
}

export default function TimePickerSection({ checkedInAt, onClose, onClear, onChangeDate }: TimePickerSectionProps) {
  const isDark = useColorScheme() === 'dark';

  return (
    <View style={[
      styles.container,
      isDark && styles.containerDark,
    ]}>
      <View style={styles.header}>
        <Text style={[styles.title, isDark && styles.titleDark]}>언제 방문했나요?</Text>
        <TouchableOpacity onPress={onClose}>
          <Text style={[styles.closeButton, isDark && styles.closeButtonDark]}>완료</Text>
        </TouchableOpacity>
      </View>
      <DateTimePicker
        value={checkedInAt || new Date()}
        mode="datetime"
        display="spinner"
        textColor={isDark ? '#F9FAFB' : '#1F2937'}
        onChange={(_, date) => {
          if (date) onChangeDate(date);
        }}
      />
      {checkedInAt && (
        <TouchableOpacity onPress={onClear} style={styles.clearButton}>
          <Text style={styles.clearText}>시각 지정 삭제</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1.5,
    borderTopColor: '#E8E0D4',
    paddingBottom: 20,
  },
  containerDark: {
    backgroundColor: '#1C1C1E',
    borderTopColor: '#38383A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
  },
  titleDark: {
    color: '#F9FAFB',
  },
  closeButton: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    backgroundColor: '#F3F0EB',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  closeButtonDark: {
    color: '#9CA3AF',
    backgroundColor: '#2C2C2E',
  },
  clearButton: {
    alignSelf: 'center',
    paddingVertical: 8,
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#C4B49A',
  },
});
