import React, { useCallback, useState } from "react";
import {
  Image,
  Modal,
  TouchableOpacity,
} from "react-native";

import posting from "../../assets/posting";
import styles from "../../styles/posting/postToiNat";
import type { PostTaxon } from "../../types/domain";
import SpeciesCard from "../UIComponents/SpeciesCard";
import SelectSpecies from "./SelectSpecies";
import type { UpdateTaxon } from "./types";

interface ImageObject {
  uri: string;
}

interface Props {
  taxon: PostTaxon;
  image: ImageObject;
  updateTaxon: UpdateTaxon;
}

const PostingHeader = ( {
  taxon,
  image,
  updateTaxon,
}: Props ) => {
  const [showModal, setShowModal] = useState( false );

  const openModal = ( ) => setShowModal( true );
  const closeModal = useCallback( () => setShowModal( false ), [] );

  return (
    <>
      <Modal
        onRequestClose={closeModal}
        visible={showModal}
      >
        <SelectSpecies
          image={image.uri}
          seekId={taxon}
          toggleSpeciesModal={closeModal}
          updateTaxon={updateTaxon}
        />
      </Modal>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={openModal}
        style={styles.card}
      >
        <SpeciesCard
          taxon={taxon}
          handlePress={openModal}
          photo={{ uri: image.uri }}
        />
        <Image
          source={posting.edit}
          style={styles.editIcon}
        />
      </TouchableOpacity>
    </>
  );
};

export default PostingHeader;
