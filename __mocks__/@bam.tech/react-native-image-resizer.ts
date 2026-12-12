import mockNodePath from "path";

export default ( {
  createResizedImage: jest.fn(
    async (
      path: string,
      _maxWidth,
      _maxHeight,
      _compressFormat,
      _quality,
      _rotation,
      outputPath: string,
    ) => {
      const filename = mockNodePath.basename( path );
      return { uri: mockNodePath.join( outputPath, filename ) };
    },
  ),
} );
