import { FlashList } from "@shopify/flash-list";
import React, { useCallback, useMemo, useState } from "react";
import { Keyboard, View } from "react-native";

import i18n from "../../i18n";
import type { ObservationPOJO } from "../../models/ObservationRealm";
import type { TaxonPOJO } from "../../models/TaxonRealm";
import styles from "../../styles/observations/observations";
import { baseTextStyles } from "../../styles/textStyles";
import { iconicTaxaNamesById } from "../../utility/dictionaries/taxonomyDicts";
import EmptyState from "../UIComponents/EmptyState";
import StyledText from "../UIComponents/StyledText";
import ObservationCard from "./ObsCard";
import SearchBar from "./SearchBar";
import SearchEmpty from "./SearchEmpty";
import SectionHeader from "./SectionHeader";

interface Section {
  id: number;
  data: ObservationPOJO[];
}

type ObservationRow = ObservationPOJO & {
  type: "observation";
  sectionId: number;
  toAnimate?: boolean;
  isLast?: boolean;
};

type Row =
  | { type: "header"; id: number; dataLength: number }
  | { type: "footerHidden" }
  | { type: "footerEmpty"; id: number }
  | { type: "footer" }
  | ObservationRow;

interface Props {
  fetchFilteredObservations: ( text: string ) => void;
  observations: Section[];
  searchText: string;
  openModal: ( photo: { uri: string } | null, taxon: TaxonPOJO ) => void;
  updateObs: ( observations: Section[] ) => void;
  clearText: () => void;
}

const ObsList = ( {
  fetchFilteredObservations,
  observations,
  searchText,
  openModal,
  updateObs,
  clearText,
}: Props ) => {
  // TODO: preferably we should use setHiddenSections to change state
  const [hiddenSections] = useState<number[]>( [] );
  const [itemScrolledId, setItemScrolledId] = useState<number | null>( null );
  const [hasAnimated, setHasAnimated] = useState<boolean>( false );

  const updateItemScrolledId = useCallback(
    ( id: number | null ) => setItemScrolledId( id ),
    []
  );

  const toggleSection = useCallback(
    ( id: number ) => {
      const updatedObs = observations.slice(); // this is needed to force a refresh of SectionList
      const idToHide = hiddenSections.indexOf( id );

      if ( idToHide !== -1 ) {
        hiddenSections.splice( idToHide, 1 );
      } else {
        hiddenSections.push( id );
      }

      updateObs( updatedObs );
    },
    [observations, hiddenSections, updateObs],
  );

  const sectionIsHidden = useCallback(
    ( id: number ) => hiddenSections.includes( id ),
    [hiddenSections]
  );

  let convertedData: Row[] = [];
  observations.map( ( section ) => {
    const { data, id } = section;
    // Push header data
    convertedData.push( { type: "header", id, dataLength: data.length } );
    // Push observation data
    if ( !sectionIsHidden( id ) ) {
      const idData = data.map( ( item, index ) => {
        // mutate in place so each card keeps the same item object across renders
        const row: ObservationRow = Object.assign( item, { type: "observation" as const, sectionId: id } );
        if ( index === 0 && id === 47126 ) {
          row.toAnimate = true;
        }
        if ( index === data.length - 1 ) {
          row.isLast = true;
        }
        return row;
      } );
      convertedData = convertedData.concat( ...idData );
    }
    // Push footer data
    if ( sectionIsHidden( id ) && data.length === 0 ) {
      convertedData.push( { type: "footerHidden" } );
    } else if ( data.length === 0 ) {
      convertedData.push( { type: "footerEmpty", id } );
    } else {
      convertedData.push( { type: "footer" } );
    }
  } );

  const renderItem = useCallback(
    ( { item }: { item: Row } ) => {
      if ( item.type === "header" ) {
        // Render header
        return (
          <SectionHeader
            id={item.id}
            dataLength={item.dataLength}
            open={!sectionIsHidden( item.id )}
            toggleSection={toggleSection}
          />
        );
      }
      if ( item.type === "footerHidden" ) {
        // Render footer for hidden section
        return <View style={styles.hiddenSectionSeparator} />;
      }
      if ( item.type === "footerEmpty" ) {
        // Render footer for hidden section
        const iconicTaxon = iconicTaxaNamesById[item.id].split( "." )[1];
        return (
          <StyledText style={[baseTextStyles.body, styles.emptyText]}>
            {i18n.t( `observations.not_seen_${iconicTaxon}` )}
          </StyledText>
        );
      }
      if ( item.type === "footer" ) {
        // Render footer
        return <View style={styles.sectionWithDataSeparator} />;
      } else {
        // Render item
        return (
          <>
            <ObservationCard
              item={item}
              itemScrolledId={itemScrolledId}
              openModal={openModal}
              updateItemScrolledId={updateItemScrolledId}
              toAnimate={!!item.toAnimate}
              hasAnimated={hasAnimated}
              setHasAnimated={setHasAnimated}
            />
            {item.isLast && <View style={styles.bottomOfSectionPadding} />}
          </>
        );
      }
    },
    [
      sectionIsHidden,
      toggleSection,
      itemScrolledId,
      openModal,
      updateItemScrolledId,
      hasAnimated,
      setHasAnimated,
    ],
  );

  const renderListFooter = () => <View style={styles.padding} />;

  const renderListEmpty = () => {
    if ( searchText.length > 0 ) {
      return <SearchEmpty clearText={clearText} />;
    } else {
      return <EmptyState />;
    }
  };

  const renderHeader = useMemo(
    () => (
      <SearchBar
        fetchFilteredObservations={fetchFilteredObservations}
        searchText={searchText}
        clearText={clearText}
      />
    ),
    [fetchFilteredObservations, searchText, clearText]
  );

  const dismissKeyboard = () => Keyboard.dismiss();

  const extractKey = ( item: Row, index: number ) => String( item ) + index;
  return (
    <FlashList
      testID="observations-list"
      keyboardDismissMode="on-drag"
      onScroll={dismissKeyboard}
      scrollEventThrottle={1}
      data={convertedData}
      keyExtractor={extractKey}
      ListHeaderComponent={renderHeader}
      renderItem={renderItem}
      getItemType={( item ) => item.type}
      ListFooterComponent={renderListFooter}
      ListEmptyComponent={renderListEmpty}
      removeClippedSubviews
    />
  );
};

export default ObsList;
