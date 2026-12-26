import type { FlashListRef, ListRenderItem } from "@shopify/flash-list";
import { FlashList } from "@shopify/flash-list";
import React, { useCallback, useRef, useState } from "react";
import {
  Image,
  Keyboard,
  StatusBar,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import icons from "../../assets/icons";
import posting from "../../assets/posting";
import i18n from "../../i18n";
import { colors } from "../../styles/global";
import { imageStyles, textStyles, viewStyles } from "../../styles/posting/selectSpecies";
import { baseTextStyles } from "../../styles/textStyles";
import type { PostTaxon } from "../../types/domain";
import { loadedOr } from "../../utility/asyncResult";
import { iconicScientificNames, iconicTaxonDictSelectSpecies } from "../../utility/dictionaries/taxonomyDicts";
import { capitalizeNames } from "../../utility/helpers";
import GreenText from "../UIComponents/GreenText";
import Padding from "../UIComponents/Padding";
import SpeciesCard from "../UIComponents/SpeciesCard";
import StyledText from "../UIComponents/StyledText";
import { useSearchSpecies } from "./hooks/postingHooks";
import type { Suggestion, UpdateTaxon } from "./types";

interface Props {
  toggleSpeciesModal: () => void;
  image: string;
  updateTaxon: UpdateTaxon;
  seekId: PostTaxon;
}

const SelectSpecies = ( {
  toggleSpeciesModal,
  image,
  updateTaxon,
  seekId,
}: Props ) => {
  const sectionList = useRef<FlashListRef<Suggestion>>( null );

  const seekSuggestion: Suggestion[] = [{
    image,
    commonName: seekId.preferredCommonName,
    scientificName: seekId.name,
    id: seekId.taxaId,
    iconicTaxonId: null,
  }];
  const [textInput, setTextInput] = useState<string | null>( null );

  // the order is important here: showing most frequently observed first
  const majorTaxaIds = [47126, 1, 47170, 3, 47158, 47119, 40151, 20978, 26036, 47178, 47115, 47686, 48222];

  const majorTaxa: Suggestion[] = majorTaxaIds.map( taxonId => {
    return {
      commonName: capitalizeNames(
        i18n.t( iconicTaxonDictSelectSpecies[taxonId] )
      ),
      scientificName: iconicScientificNames[taxonId],
      id: taxonId,
      iconicTaxonId: taxonId,
    };
  } );

  const suggestions = loadedOr( useSearchSpecies( textInput ), [] );

  let data: Suggestion[] = [];
  if ( suggestions.length === 0 ) {
    data = [
      { header: "posting.id", type: "header" },
      ...seekSuggestion,
    ];
  } else {
    data = [
      { header: "posting.id", type: "headerNoText" },
      ...suggestions,
    ];
  }
  data = data.concat( [
      { header: "posting.major_taxa", type: "header" },
      ...majorTaxa,
  ] );

  const handleTextChange = useCallback( ( text: string ) => setTextInput( text ), [] );

  const renderItem: ListRenderItem<Suggestion> = useCallback(
    ( { item } ) => {
      if ( item.type === "header" ) {
        return (
          <View style={viewStyles.headerMargins}>
            <GreenText text={item.header ?? ""} />
          </View>
        );
      }
      if ( item.type === "headerNoText" ) {
        return <View style={viewStyles.suggestionsTopMargin} />;
      }
      const handlePress = () => {
        updateTaxon( item.id, item.commonName, item.scientificName );
        toggleSpeciesModal();
      };

      const taxon = {
        preferredCommonName: item.commonName,
        name: item.scientificName,
        iconicTaxonId: item.iconicTaxonId,
      };

      const photo = item.image ? { uri: item.image } : undefined; // account for null case

      return (
        <View key={`${item.scientificName}${item.id}`} style={viewStyles.card}>
          <SpeciesCard taxon={taxon} handlePress={handlePress} photo={photo} />
        </View>
      );
    },
    [updateTaxon, toggleSpeciesModal],
  );

  const extractKey = ( _item: Suggestion, index: number ) => index.toString( );

  const renderPadding = ( ) => <SafeAreaView edges={["bottom"]}>
    <Padding />
  </SafeAreaView>;
  const dismissKeyboard = ( ) => Keyboard.dismiss( );

  return (
    <SafeAreaView
      testID="select-species-container"
      style={viewStyles.container}
      edges={["top"]}
    >
      <StatusBar barStyle="light-content" />
      <View style={viewStyles.header}>
        <TouchableOpacity
          accessibilityLabel={i18n.t( "accessibility.back" )}
          accessible
          onPress={toggleSpeciesModal}
          style={viewStyles.backButton}
        >
          <Image source={icons.backButton} />
        </TouchableOpacity>
        <StyledText style={[baseTextStyles.button, textStyles.topHeader]}>
          {i18n.t( "posting.what_seen" ).toLocaleUpperCase()}
        </StyledText>
      </View>
      <View style={viewStyles.photoContainer}>
        {image && <Image source={{ uri: image }} style={imageStyles.image} />}
      </View>
      <View style={viewStyles.row}>
        <Image
          source={posting.searchGreen}
          tintColor={colors.white}
          style={imageStyles.search}
        />
        <TextInput
          accessibilityLabel="Text input field"
          onChangeText={handleTextChange}
          placeholder={i18n.t( "posting.look_up" )}
          placeholderTextColor={colors.placeholderGray}
          style={[baseTextStyles.inputField, textStyles.inputField]}
          defaultValue={textInput ?? undefined}
        />
      </View>
      <FlashList
        ref={sectionList}
        contentContainerStyle={viewStyles.whiteContainer}
        data={data}
        keyExtractor={extractKey}
        ListFooterComponent={renderPadding}
        renderItem={renderItem}
        getItemType={( item: Suggestion ) => {
          if ( item.hasOwnProperty( "type" ) ) {
            return item.type;
          }
          return "suggestion";
        }}
        keyboardDismissMode="on-drag"
        onScroll={dismissKeyboard}
      />
    </SafeAreaView>
  );
};

export default SelectSpecies;
