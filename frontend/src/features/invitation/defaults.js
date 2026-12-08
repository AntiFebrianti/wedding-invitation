// Foto contoh abstrak (bukan foto orang) dipakai bila admin belum mengunggah foto sendiri
import imgSlide1 from '../../assets/invitation/slide1.jpg'
import imgSlide2 from '../../assets/invitation/slide2.jpg'
import imgSlide3 from '../../assets/invitation/slide3.jpg'
import imgBride from '../../assets/invitation/bride.jpg'
import imgGroom from '../../assets/invitation/groom.jpg'
import { cdn } from '../../shared/media.js'

export const aDEF_SLIDES = [imgSlide1, imgSlide2, imgSlide3]
export const vDEF_PORTRAIT = { BRIDE: imgBride, GROOM: imgGroom }

export const coverSlides = (vCfg) => (vCfg.CoverUrls?.length ? vCfg.CoverUrls.map((s) => cdn(s, 1080)) : aDEF_SLIDES)
export const bgSlides = (vCfg) => (vCfg.BgUrls?.length ? vCfg.BgUrls.map((s) => cdn(s, 1080)) : coverSlides(vCfg))
