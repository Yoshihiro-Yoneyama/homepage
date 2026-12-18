package yoneyama.dev.homepage.infrastructure.image;

import java.awt.geom.AffineTransform;

enum ExifOrientation {
  NORMAL,
  FLIP_HORIZONTAL,
  ROTATE_180,
  FLIP_VERTICAL,
  TRANSPOSE,
  ROTATE_90,
  TRANSVERSE,
  ROTATE_270;

  private static final int ORIENTATION_TAG = 0x0112;
  private static final int SHORT_TYPE = 3;
  private static final int START_OF_SCAN = 0xDA;
  private static final int END_OF_IMAGE = 0xD9;
  private static final int APP1 = 0xE1;
  private static final byte[] EXIF_HEADER = {'E', 'x', 'i', 'f', 0, 0};

  static ExifOrientation of(byte[] jpeg) {
    try {
      return find(new Bytes(jpeg));
    } catch (IndexOutOfBoundsException e) {
      return NORMAL;
    }
  }

  boolean swapsSides() {
    return ordinal() >= TRANSPOSE.ordinal();
  }

  AffineTransform transform(int width, int height) {
    return switch (this) {
      case NORMAL -> new AffineTransform();
      case FLIP_HORIZONTAL -> new AffineTransform(-1, 0, 0, 1, width, 0);
      case ROTATE_180 -> new AffineTransform(-1, 0, 0, -1, width, height);
      case FLIP_VERTICAL -> new AffineTransform(1, 0, 0, -1, 0, height);
      case TRANSPOSE -> new AffineTransform(0, 1, 1, 0, 0, 0);
      case ROTATE_90 -> new AffineTransform(0, 1, -1, 0, height, 0);
      case TRANSVERSE -> new AffineTransform(0, -1, -1, 0, height, width);
      case ROTATE_270 -> new AffineTransform(0, -1, 1, 0, 0, width);
    };
  }

  private static ExifOrientation find(Bytes jpeg) {
    int position = 2;
    while (position + 4 <= jpeg.length() && jpeg.u8(position) == 0xFF) {
      int marker = jpeg.u8(position + 1);
      if (marker == START_OF_SCAN || marker == END_OF_IMAGE) {
        return NORMAL;
      }
      int segmentLength = jpeg.u16(position + 2, false);
      if (segmentLength < 2) {
        return NORMAL;
      }
      int dataStart = position + 4;
      int segmentEnd = position + 2 + segmentLength;
      if (marker == APP1
          && segmentEnd <= jpeg.length()
          && jpeg.startsWith(dataStart, EXIF_HEADER)) {
        return fromTiff(jpeg.slice(dataStart + EXIF_HEADER.length, segmentEnd));
      }
      position = segmentEnd;
    }
    return NORMAL;
  }

  private static ExifOrientation fromTiff(Bytes tiff) {
    boolean littleEndian = tiff.u8(0) == 'I' && tiff.u8(1) == 'I';
    boolean bigEndian = tiff.u8(0) == 'M' && tiff.u8(1) == 'M';
    if (!littleEndian && !bigEndian || tiff.u16(2, littleEndian) != 42) {
      return NORMAL;
    }
    long directory = tiff.u32(4, littleEndian);
    if (directory < 8 || directory > tiff.length() - 2) {
      return NORMAL;
    }
    int entries = tiff.u16((int) directory, littleEndian);
    for (int index = 0; index < entries; index++) {
      int entry = (int) directory + 2 + index * 12;
      if (tiff.u16(entry, littleEndian) == ORIENTATION_TAG
          && tiff.u16(entry + 2, littleEndian) == SHORT_TYPE) {
        int value = tiff.u16(entry + 8, littleEndian);
        return value >= 1 && value <= values().length ? values()[value - 1] : NORMAL;
      }
    }
    return NORMAL;
  }

  private record Bytes(byte[] array, int offset, int end) {

    Bytes(byte[] array) {
      this(array, 0, array.length);
    }

    int length() {
      return end - offset;
    }

    Bytes slice(int from, int to) {
      if (from < 0 || to > length() || from > to) {
        throw new IndexOutOfBoundsException(from);
      }
      return new Bytes(array, offset + from, offset + to);
    }

    int u8(int index) {
      if (index < 0 || index >= length()) {
        throw new IndexOutOfBoundsException(index);
      }
      return array[offset + index] & 0xFF;
    }

    int u16(int index, boolean littleEndian) {
      int first = u8(index);
      int second = u8(index + 1);
      return littleEndian ? second << 8 | first : first << 8 | second;
    }

    long u32(int index, boolean littleEndian) {
      long high = u16(littleEndian ? index + 2 : index, littleEndian);
      long low = u16(littleEndian ? index : index + 2, littleEndian);
      return high << 16 | low;
    }

    boolean startsWith(int index, byte[] prefix) {
      for (int i = 0; i < prefix.length; i++) {
        if (u8(index + i) != (prefix[i] & 0xFF)) {
          return false;
        }
      }
      return true;
    }
  }
}
