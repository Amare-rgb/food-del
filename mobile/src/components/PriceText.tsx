import React from 'react';
import {
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { CURRENCY, formatAmount } from '../utils/format';

interface PriceTextProps {
  amount: number | string | undefined | null;
  style?: StyleProp<TextStyle>;
  currencyStyle?: StyleProp<TextStyle>;
  prefix?: string;
  currencySize?: number;
  numberOfLines?: number;
}

/**
 * Renders numeric amounts crisply while keeping the "ETB" unit compact (~60% of
 * the numeric font size) so KPI values and card prices stay clean and readable.
 */
const PriceText: React.FC<PriceTextProps> = ({
  amount,
  style,
  currencyStyle,
  prefix = '',
  currencySize,
  numberOfLines,
}) => {
  const flatStyle = StyleSheet.flatten(style) || {};
  const baseFontSize =
    typeof flatStyle.fontSize === 'number' ? flatStyle.fontSize : 14;
  const resolvedCurrencySize =
    currencySize ?? Math.max(9, Math.round(baseFontSize * 0.6));

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {prefix}
      {formatAmount(amount)}{' '}
      <Text
        style={[
          {
            fontSize: resolvedCurrencySize,
            fontWeight: '700',
            letterSpacing: 0.25,
          },
          currencyStyle,
        ]}
      >
        {CURRENCY}
      </Text>
    </Text>
  );
};

export default PriceText;
