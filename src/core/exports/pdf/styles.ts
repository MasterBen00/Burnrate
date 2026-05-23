import { StyleSheet } from '@react-pdf/renderer';

export const colors = {
  primary: '#1a1a1a',
  muted: '#6b7280',
  border: '#e5e7eb',
  bg: '#f9fafb',
};

export const shared = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 8,
    color: colors.primary,
    padding: 40,
    lineHeight: 1.4,
  },
  h1: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 2,
  },
  h2: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 5,
    marginTop: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 3,
  },
  paragraph: {
    marginBottom: 6,
    lineHeight: 1.6,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 3,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 3,
  },
  cell: {
    flex: 1,
    paddingHorizontal: 3,
    fontSize: 7.5,
  },
  cellBold: {
    flex: 1,
    paddingHorizontal: 3,
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
  },
  muted: {
    color: colors.muted,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 40,
    right: 40,
    fontSize: 7,
    color: colors.muted,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
