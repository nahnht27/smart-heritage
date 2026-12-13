import { StyleSheet } from 'react-native';
import { palette } from '../../constants/palette';

/** Text input look shared by the auth form fields. */
export const inputStyles = StyleSheet.create({
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: palette.slate300,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: palette.slate900,
    backgroundColor: palette.slate50,
  },
  inputError: {
    borderColor: palette.redBright,
    backgroundColor: '#FEF2F2',
  },
});
